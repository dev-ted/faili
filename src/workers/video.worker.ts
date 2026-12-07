/// <reference lib="webworker" />
import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  Input,
  MkvOutputFormat,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
  getFirstEncodableVideoCodec,
  type InputVideoTrack,
  type VideoCodec,
} from "mediabunny"
import {
  VIDEO_FORMATS,
  fitShortSide,
  formatBytes,
  formatDuration,
  sizePlan,
  stepDown,
  type VideoFormat,
} from "@/lib/formats"

export type VideoQuality = "low" | "medium" | "high"

export interface VideoSettings {
  /** "original" keeps each video's own container: a MOV stays a MOV. */
  format: VideoFormat | "original"
  quality: VideoQuality
  /** 1080 → "1080p": the short side, so portrait clips work too. null keeps the size. */
  shortSide: number | null
  audio: boolean
  /** Aim for a file size instead of a quality level. */
  targetBytes: number | null
}

export interface VideoRequest {
  file: File
  to: VideoFormat
  /** The output uses the same container as the input, so the original is a valid answer. */
  sameContainer: boolean
  settings: VideoSettings
}

export type VideoMessage =
  | { type: "meta"; thumb: Blob | null; duration: number }
  | { type: "progress"; progress: number }
  /** The last try overshot the size limit; encoding again, smaller. */
  | { type: "retry"; pass: number }
  | {
      type: "done"
      /** null: the original already does the job, hand it back untouched. */
      buffer: ArrayBuffer | null
      width: number
      height: number
      /** Sound was asked for but this browser couldn't encode it, so it's missing. */
      audioDropped: boolean
      /** Still over the size limit after the second try. */
      overTarget: boolean
    }
  | { type: "error"; error: string }

// Most compatible first. H.264 plays everywhere; VP9 is the WebM workhorse.
const CODECS: Record<VideoFormat, VideoCodec[]> = {
  mp4: ["avc", "hevc"],
  mov: ["avc", "hevc"],
  webm: ["vp9", "av1", "vp8"],
  mkv: ["avc", "hevc", "vp9", "av1"],
}

const CODEC_NAMES: Partial<Record<VideoCodec, string>> = {
  avc: "H.264",
  hevc: "HEVC (H.265)",
  vp9: "VP9",
  av1: "AV1",
  vp8: "VP8",
  prores: "ProRes",
}

const post = (message: VideoMessage, transfer: Transferable[] = []) =>
  self.postMessage(message, transfer)

self.onmessage = async ({ data }: MessageEvent<VideoRequest>) => {
  try {
    await run(data)
  } catch (error) {
    post({
      type: "error",
      error:
        error instanceof Error && error.message
          ? error.message
          : "This video couldn't be processed.",
    })
  }
}

const open = (file: File) =>
  new Input({ source: new BlobSource(file), formats: ALL_FORMATS })

async function run({ file, to, sameContainer, settings }: VideoRequest) {
  const track = await open(file)
    .getPrimaryVideoTrack()
    .catch(() => {
      throw new Error(
        "This file couldn't be opened. It may be damaged, or not a video."
      )
    })
  if (!track) throw new Error("There's no video track in this file.")
  if (!(await track.canDecode())) {
    const name = (track.codec && CODEC_NAMES[track.codec]) ?? "video"
    throw new Error(
      `This browser can't read the ${name} inside this file. Try it in Chrome or Safari.`
    )
  }

  const duration = await track.computeDuration()
  post({ type: "meta", thumb: await poster(track, duration), duration })

  const source = { width: track.displayWidth, height: track.displayHeight }
  const target = settings.targetBytes

  // Already small enough and already the right format: nothing to gain.
  if (target && sameContainer && file.size <= target) {
    post({
      type: "done",
      buffer: null,
      ...source,
      audioDropped: false,
      overTarget: false,
    })
    return
  }

  let shortSide = settings.shortSide
  let bitrate: number | null = null
  if (target) {
    const plan = sizePlan(target, duration, {
      ...source,
      shortSide,
      audio: settings.audio,
    })
    if (!plan)
      throw new Error(
        `${formatBytes(target)} is too small for ${formatDuration(duration)} of video. Pick a bigger size.`
      )
    shortSide = plan.shortSide
    // Asking for more than the source has only adds bytes, never detail.
    const sourceBitrate = await track.getAverageBitrate().catch(() => null)
    bitrate = sourceBitrate
      ? Math.min(plan.bitrate, sourceBitrate)
      : plan.bitrate
  }

  let { width, height } = fitShortSide(source.width, source.height, shortSide)

  // Keeping the format also keeps the codec when we can: an HEVC clip from a
  // phone re-encoded as H.264 would come out bigger.
  const candidates = CODECS[to]
  const preferred =
    settings.format === "original" &&
    track.codec &&
    candidates.includes(track.codec)
      ? [track.codec, ...candidates.filter((c) => c !== track.codec)]
      : candidates
  const codec = await getFirstEncodableVideoCodec(preferred, { width, height })
  if (!codec) {
    const other = to === "webm" ? "MP4" : "WebM"
    throw new Error(
      `This browser can't make ${VIDEO_FORMATS[to].label} video. Try ${other} instead.`
    )
  }

  let result = await encode(file, to, settings, {
    width,
    height,
    codec,
    bitrate,
  })
  // Encoders land near the bitrate, not on it, and on very busy footage some
  // won't go below a floor at all. Each extra pass either trims the bitrate
  // (it listened, just overshot) or drops a resolution step (it didn't).
  for (let pass = 2; pass <= 4; pass++) {
    const size = result.buffer.byteLength
    if (!target || !bitrate || size <= target) break
    const delivered = (size * 8) / duration
    const listened = delivered <= (bitrate + 96_000) * 1.25
    if (listened) {
      bitrate = Math.floor(bitrate * (target / size) * 0.95)
    } else {
      const lower = stepDown(Math.min(width, height))
      if (!lower) break
      ;({ width, height } = fitShortSide(source.width, source.height, lower))
    }
    post({ type: "retry", pass })
    result = await encode(file, to, settings, {
      width,
      height,
      codec,
      bitrate,
    })
  }

  post(
    {
      type: "done",
      buffer: result.buffer,
      width,
      height,
      audioDropped: result.audioDropped,
      overTarget: !!target && result.buffer.byteLength > target,
    },
    [result.buffer]
  )
}

async function encode(
  file: File,
  to: VideoFormat,
  settings: VideoSettings,
  {
    width,
    height,
    codec,
    bitrate,
  }: {
    width: number
    height: number
    codec: VideoCodec
    bitrate: number | null
  }
) {
  const output = new Output({
    // Fast start puts the index up front, so the result plays while it streams.
    format:
      to === "mp4"
        ? new Mp4OutputFormat({ fastStart: "in-memory" })
        : to === "mov"
          ? new MovOutputFormat({ fastStart: "in-memory" })
          : to === "webm"
            ? new WebMOutputFormat()
            : new MkvOutputFormat(),
    // ponytail: the result is held in memory; multi-GB outputs need StreamTarget + the File System Access API.
    target: new BufferTarget(),
  })

  const conversion = await Conversion.init({
    input: open(file),
    output,
    tracks: "primary",
    showWarnings: false,
    // Like images: no location, device or date tags ride along. Rotation is
    // track data, not a tag, so portrait clips stay upright.
    tags: {},
    video: {
      width,
      height,
      fit: "contain",
      codec,
      quality: bitrate
        ? new Quality({ bitrate, bitrateMode: "constant" })
        : new Quality(settings.quality),
    },
    audio: {
      discard: !settings.audio,
      // With a size limit, sound gets a known bitrate so the maths holds.
      // Otherwise it's copied as-is when the container allows it.
      quality: bitrate ? new Quality({ bitrate: 96_000 }) : undefined,
    },
  })
  if (!conversion.isValid)
    throw new Error("This video can't be converted in this browser.")

  const audioDropped =
    settings.audio &&
    conversion.discardedTracks.some(
      (d) => d.track.isAudioTrack() && d.reason !== "discarded_by_user"
    )

  // Progress fires per frame; 10 updates a second is plenty for a bar.
  let last = 0
  conversion.onProgress = (progress) => {
    const now = performance.now()
    if (now - last < 100) return
    last = now
    post({ type: "progress", progress })
  }

  await conversion.execute()
  const buffer = output.target.buffer
  if (!buffer) throw new Error("The encoder finished without a file.")
  return { buffer, audioDropped }
}

/** A frame a little way in (first frames are often black), as a small WebP. */
async function poster(
  track: InputVideoTrack,
  duration: number
): Promise<Blob | null> {
  try {
    const sink = new CanvasSink(track, {
      width: Math.min(320, track.displayWidth),
    })
    const start = await track.getFirstTimestamp()
    const frame = await sink.getCanvas(start + Math.min(1, duration * 0.1))
    if (!frame || !("convertToBlob" in frame.canvas)) return null
    return await frame.canvas.convertToBlob({
      type: "image/webp",
      quality: 0.8,
    })
  } catch {
    return null
  }
}
