pub const CATEGORIES: [(&str, &[&str], &[&str]); 6] = [
    (
        "Video",
        &[
            ".mp4", ".m4v", ".mkv", ".webm", ".mov", ".f4v", ".3gp", ".3g2", ".mts", ".m2ts",
            ".ts", ".avi", ".wmv", ".mpg", ".mpeg", ".flv", ".vob", ".mxf", ".ogv", ".ogx",
            ".gxf", ".h264", ".divx", ".swf", ".amv", ".asf", ".nut", ".ivf", ".y4m", ".gif",
            ".apng", ".webp", ".avif", ".jxl",
        ],
        &[
            "MP4", "M4V", "MKV", "WEBM", "MOV", "F4V", "3GP", "3G2", "MTS", "M2TS", "TS", "AVI",
            "WMV", "MPG", "MPEG", "FLV", "VOB", "MXF", "OGV", "OGX", "GXF", "H264", "DIVX", "SWF",
            "AMV", "ASF", "NUT", "IVF", "Y4M", "GIF", "APNG", "WEBP", "AVIF", "JXL",
        ],
    ),
    (
        "Image",
        &[
            ".png", ".jpg", ".jpeg", ".jpe", ".jfif", ".webp", ".gif", ".gif87", ".svg", ".svgz",
            ".jxl", ".avif", ".heic", ".heif", ".mpo", ".ico", ".bmp", ".bmp2", ".bmp3", ".cur",
            ".ani", ".icns", ".hdr", ".mat", ".pbm", ".pfm", ".pgm", ".pnm", ".ppm", ".tiff",
            ".tif", ".tiff64", ".eps", ".psd", ".psb", ".qoi", ".dds", ".exr", ".farbfeld", ".ff",
            ".pam", ".dcm", ".nef", ".cr2", ".arw", ".dng", ".xcf", ".rw2", ".raf", ".orf",
            ".pef", ".mos", ".raw", ".dcr", ".crw", ".cr3", ".3fr", ".erf", ".mrw", ".mef",
            ".nrw", ".srw", ".sr2", ".srf", ".aai", ".avs", ".cin", ".dcx", ".dpx", ".dxt1",
            ".dxt5", ".fax", ".fit", ".fits", ".fl32", ".fts", ".g3", ".hrz", ".icb", ".icon",
            ".ipl", ".j2c", ".j2k", ".jng", ".jp2", ".jpc", ".jpm", ".jps", ".miff", ".mng",
            ".mtv", ".otb", ".palm", ".pcd", ".pcds", ".pct", ".pcx", ".pdb", ".pgx", ".phm",
            ".picon", ".pict", ".pjpeg", ".png00", ".png24", ".png32", ".png48", ".png64",
            ".png8", ".ptif", ".ras", ".rgf", ".sgi", ".six", ".sixel", ".sun", ".tga", ".vda",
            ".vicar", ".viff", ".vips", ".vst", ".wbmp", ".wpg", ".xbm", ".xpm", ".xv",
        ],
        &[
            "PNG", "JPG", "JPEG", "JPE", "JFIF", "WEBP", "GIF", "GIF87", "SVG", "SVGZ", "JXL",
            "AVIF", "ICO", "BMP", "BMP2", "BMP3", "CUR", "HDR", "MAT", "PBM", "PFM", "PGM",
            "PNM", "PPM", "TIFF", "TIF", "TIFF64", "EPS", "PSD", "PSB", "DDS", "EXR", "FARBFELD",
            "FF", "PAM", "AAI", "AVS", "CIN", "DCX", "DPX", "DXT1", "DXT5", "FAX", "FIT", "FITS",
            "FL32", "FTS", "G3", "HRZ", "ICB", "ICON", "IPL", "J2C", "J2K", "JNG", "JP2", "JPC",
            "JPM", "JPS", "MIFF", "MNG", "MTV", "OTB", "PALM", "PCD", "PCDS", "PCT", "PCX", "PDB",
            "PGX", "PHM", "PICON", "PICT", "PJPEG", "PNG00", "PNG24", "PNG32", "PNG48", "PNG64",
            "PNG8", "PTIF", "RAS", "RGF", "SGI", "SIX", "SIXEL", "SUN", "TGA", "VDA", "VICAR",
            "VIFF", "VST", "WBMP", "XBM", "XPM", "XV",
        ],
    ),
    (
        "Audio",
        &[
            ".mp3", ".wav", ".flac", ".ogg", ".mogg", ".oga", ".opus", ".aac", ".alac", ".m4a",
            ".caf", ".qoa", ".wma", ".ac3", ".aiff", ".aifc", ".aif", ".mp1", ".mp2", ".mpc",
            ".dsd", ".dsf", ".dff", ".mqa", ".au", ".m4b", ".voc", ".tta", ".amr", ".ape",
        ],
        &[
            "MP3", "WAV", "FLAC", "OGG", "OGA", "OPUS", "AAC", "ALAC", "M4A", "QOA", "WMA", "AC3",
            "AIFF", "AIFC", "AIF", "MP2", "AU", "M4B", "VOC", "TTA",
        ],
    ),
    (
        "Document",
        &[
            ".docx", ".md", ".html", ".rtf", ".csv", ".tsv", ".json", ".rst", ".epub", ".odt",
            ".docbook", ".ipynb", ".typ", ".opml", ".org", ".fb2", ".tex", ".man", ".jats",
            ".adoc",
        ],
        &[
            "DOCX", "MD", "HTML", "JSON", "RST", "EPUB", "ODT", "DOCBOOK", "IPYNB", "TYP", "OPML",
            "ORG", "FB2", "TEX", "MAN", "JATS", "ADOC",
        ],
    ),
    (
        "MIDI",
        &[".mid", ".midi", ".rmi", ".kar", ".xmf", ".mxmf"],
        &["MIDI", "WAV", "MP3", "FLAC", "OGG", "OPUS"],
    ),
    (
        "SoundFont",
        &[".sf2", ".sf3", ".sfogg", ".dls"],
        &["SF2", "SF3", "WAV"],
    ),
];

