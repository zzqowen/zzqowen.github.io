import { AppWindow, Braces, Code2, Images, ScanLine } from 'lucide-react'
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
      zh: '批量压缩图片，自由调整尺寸，并在 PNG、JPEG、WebP 间转换。',
      en: 'Compress, resize and convert images between PNG, JPEG and WebP.',
    },
    icon: Images,
    accent: 'blue',
    keywords: ['image', '图片', '压缩', 'compress', '转换', 'convert', '缩放', 'resize', 'png', 'jpeg', 'webp'],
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
      zh: '面向开发的实用小工具：文本对比、Markdown 预览、进制转换、UUID、加解密、正则、密码与图片 base64。',
      en: 'Developer utilities: text diff, Markdown preview, base conversion, UUID, crypto, regex, passwords and image base64.',
    },
    icon: Code2,
    accent: 'blue',
    keywords: ['code', '代码', '开发', 'developer', 'diff', 'markdown', 'uuid', '加密', 'crypto', '正则', 'regex', '密码', 'password', 'base64', '进制', 'base'],
  },
]

export function getModuleById(id: string | undefined) {
  return moduleRegistry.find((module) => module.id === id)
}
