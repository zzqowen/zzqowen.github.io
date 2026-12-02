import { AppWindow, Braces, Clapperboard, Code2, Images, ScanLine } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { LocalizedText } from '../i18n/localize'

export interface SiteModule {
  id: string
  name: LocalizedText
  description: LocalizedText
  icon: LucideIcon
  accent: 'lime' | 'blue' | 'amber'
  keywords: string[]
}

export const moduleRegistry: SiteModule[] = [
  {
    id: 'json',
    name: { zh: 'JSON 工具', en: 'JSON Tools' },
    description: {
      zh: '格式化、校验与多份对比 JSON，支持树形展开和差异高亮。',
      en: 'Format, validate and compare JSON with tree views and inline highlights.',
    },
    icon: Braces,
    accent: 'lime',
    keywords: ['json', '格式化', 'format', '校验', 'validate', '压缩', 'minify', '对比', 'diff', '开发', 'developer'],
  },
  {
    id: 'image',
    name: { zh: '图片工具', en: 'Image Tools' },
    description: {
      zh: '批量压缩图片、调整尺寸，在 PNG、JPEG、WebP 间转换，并做图片与 base64 互转。',
      en: 'Compress, resize and convert images between PNG, JPEG and WebP, and convert between images and base64.',
    },
    icon: Images,
    accent: 'blue',
    keywords: ['image', '图片', '压缩', 'compress', '转换', 'convert', '缩放', 'resize', 'png', 'jpeg', 'webp', 'base64'],
  },
  {
    id: 'video',
    name: { zh: '视频工具', en: 'Video Tools' },
    description: {
      zh: '本地播放视频（MP4 / WebM / M3U8 / FLV），支持粘贴流地址，可查看时长、分辨率与文件大小。',
      en: 'Play videos locally (MP4 / WebM / M3U8 / FLV) or via a stream URL, and inspect duration, resolution and file size.',
    },
    icon: Clapperboard,
    accent: 'amber',
    keywords: ['video', '视频', '播放', 'play', 'mp4', 'm3u8', 'flv', 'hls', '流', 'stream', '直播', 'live', '时长', 'resolution', '分辨率'],
  },
  {
    id: 'app',
    name: { zh: 'APP 解析', en: 'APP Inspector' },
    description: {
      zh: '拖入 APK 或 IPA，本地解析应用图标、包名、版本与权限。',
      en: 'Drop an APK or IPA to inspect its icon, package name, version and permissions locally.',
    },
    icon: AppWindow,
    accent: 'amber',
    keywords: ['apk', 'ipa', 'android', 'ios', 'bundle', 'manifest', 'plist', 'app', '图标', 'icon'],
  },
  {
    id: 'barcode',
    name: { zh: '条码生成', en: 'Barcode Generator' },
    description: {
      zh: '生成二维码与一维条形码，支持自定义颜色、码点形状和中心图标。',
      en: 'Generate QR codes and 1D barcodes with custom colors, dot styles and a center logo.',
    },
    icon: ScanLine,
    accent: 'lime',
    keywords: ['barcode', 'qrcode', '二维码', '条形码', '条码', 'qr', '生成', 'generator', '二维码图标', 'logo'],
  },
  {
    id: 'code',
    name: { zh: '代码开发', en: 'Code Dev' },
    description: {
      zh: '面向开发的实用小工具：文本对比、Markdown 预览、进制转换、UUID、加解密、正则与密码生成。',
      en: 'Developer utilities: text diff, Markdown preview, base conversion, UUID, crypto, regex and password generation.',
    },
    icon: Code2,
    accent: 'blue',
    keywords: ['code', '代码', '开发', 'developer', 'diff', 'markdown', 'uuid', '加密', 'crypto', '正则', 'regex', '密码', 'password', 'base64', '进制', 'base'],
  },
]

export function getModuleById(id: string | undefined) {
  return moduleRegistry.find((module) => module.id === id)
}
