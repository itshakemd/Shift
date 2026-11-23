export type ConversionCategory =
  | "image"
  | "video"
  | "audio"
  | "document"
  | "midi"
  | "soundfont";

export interface ConversionProgress {
  phase: "loading" | "converting" | "saving" | "done";
  progress: number;
  message: string;
}

export interface ConversionResult {
  data: Uint8Array;
  extension: string;
  isZip?: boolean;
}

export const FORMAT_CATEGORIES: Record<
  ConversionCategory,
  { inputs: string[]; targets: string[] }
> = {
  image: {
    inputs: [
      "png", "jpg", "jpeg", "jpe", "jfif", "webp", "gif", "gif87", "svg", "svgz",
      "jxl", "avif", "heic", "heif", "mpo", "ico", "bmp", "bmp2", "bmp3", "cur",
      "ani", "icns", "hdr", "mat", "pbm", "pfm", "pgm", "pnm", "ppm", "tiff",
      "tif", "tiff64", "eps", "psd", "psb", "qoi", "dds", "exr", "farbfeld",
      "ff", "pam", "dcm", "nef", "cr2", "arw", "dng", "xcf", "rw2", "raf",
      "orf", "pef", "mos", "raw", "dcr", "crw", "cr3", "3fr", "erf", "mrw",
      "mef", "nrw", "srw", "sr2", "srf", "aai", "avs", "cin", "dcx", "dpx",
      "dxt1", "dxt5", "fax", "fit", "fits", "fl32", "fts", "g3", "hrz", "icb",
      "icon", "ipl", "j2c", "j2k", "jng", "jp2", "jpc", "jpm", "jps", "miff",
      "mng", "mtv", "otb", "palm", "pcd", "pcds", "pct", "pcx", "pdb", "pgx",
      "phm", "picon", "pict", "pjpeg", "png00", "png24", "png32", "png48",
      "png64", "png8", "ptif", "ras", "rgf", "sgi", "six", "sixel", "sun",
      "tga", "vda", "vicar", "viff", "vips", "vst", "wbmp", "wpg", "xbm",
      "xpm", "xv",
    ],
    targets: [
      "png", "jpg", "jpeg", "jpe", "jfif", "webp", "gif", "gif87", "svg", "svgz",
      "jxl", "avif", "ico", "bmp", "bmp2", "bmp3", "cur", "hdr", "mat", "pbm",
      "pfm", "pgm", "pnm", "ppm", "tiff", "tif", "tiff64", "eps", "psd", "psb",
      "dds", "exr", "farbfeld", "ff", "pam", "aai", "avs", "cin", "dcx", "dpx",
      "dxt1", "dxt5", "fax", "fit", "fits", "fl32", "fts", "g3", "hrz", "icb",
      "icon", "ipl", "j2c", "j2k", "jng", "jp2", "jpc", "jpm", "jps", "miff",
      "mng", "mtv", "otb", "palm", "pcd", "pcds", "pct", "pcx", "pdb", "pgx",
      "phm", "picon", "pict", "pjpeg", "png00", "png24", "png32", "png48",
      "png64", "png8", "ptif", "ras", "rgf", "sgi", "six", "sixel", "sun",
      "tga", "vda", "vicar", "viff", "vst", "wbmp", "xbm", "xpm", "xv",
    ],
  },
  video: {
    inputs: [
      "mp4", "m4v", "mkv", "webm", "mov", "f4v", "3gp", "3g2", "mts", "m2ts",
      "ts", "avi", "wmv", "mpg", "mpeg", "flv", "vob", "mxf", "ogv", "ogx",
      "gxf", "h264", "divx", "swf", "amv", "asf", "nut", "ivf", "y4m", "gif",
      "apng", "webp", "avif", "jxl",
    ],
    targets: [
      "mp4", "m4v", "mkv", "webm", "mov", "f4v", "3gp", "3g2", "mts", "m2ts",
      "ts", "avi", "wmv", "mpg", "mpeg", "flv", "vob", "mxf", "ogv", "ogx",
      "gxf", "h264", "divx", "swf", "amv", "asf", "nut", "ivf", "y4m", "gif",
      "apng", "webp", "avif", "jxl",
    ],
  },
  audio: {
    inputs: [
      "mp3", "wav", "flac", "ogg", "mogg", "oga", "opus", "aac", "alac", "m4a",
      "caf", "qoa", "wma", "ac3", "aiff", "aifc", "aif", "mp1", "mp2", "mpc",
      "dsd", "dsf", "dff", "mqa", "au", "m4b", "voc", "tta", "amr", "ape",
    ],
    targets: [
      "mp3", "wav", "flac", "ogg", "oga", "opus", "aac", "alac", "m4a", "qoa",
      "wma", "ac3", "aiff", "aifc", "aif", "mp2", "au", "m4b", "voc", "tta",
    ],
  },
  document: {
    inputs: [
      "docx", "md", "html", "rtf", "csv", "tsv", "json", "rst", "epub", "odt",
      "docbook", "ipynb", "typ", "opml", "org", "fb2", "tex", "man", "jats",
      "adoc",
    ],
    targets: [
      "docx", "md", "html", "json", "rst", "epub", "odt", "docbook", "ipynb",
      "typ", "opml", "org", "fb2", "tex", "man", "jats", "adoc",
    ],
  },
  midi: {
    inputs: ["mid", "midi", "rmi", "kar", "xmf", "mxmf"],
    targets: ["mid", "midi", "rmi", "kar", "wav", "mp3", "flac", "ogg", "opus", "aac"],
  },
  soundfont: {
    inputs: ["sf2", "sf3", "sfogg", "dls"],
    targets: ["sf2", "sf3", "sfogg", "dls", "wav"],
  },
};

export function normalizeExt(extOrName: string): string {
  const clean = extOrName.trim().toLowerCase();
  const idx = clean.lastIndexOf(".");
  if (idx !== -1) {
    return clean.slice(idx + 1);
  }
  return clean;
}

export function detectCategory(ext: string): ConversionCategory | null {
  const norm = normalizeExt(ext);
  for (const cat of ["midi", "soundfont", "document", "audio"] as const) {
    if (FORMAT_CATEGORIES[cat].inputs.includes(norm)) {
      return cat;
    }
  }
  if (FORMAT_CATEGORIES.image.inputs.includes(norm)) {
    return "image";
  }
  if (FORMAT_CATEGORIES.video.inputs.includes(norm)) {
    return "video";
  }
  return null;
}
