import { lazy } from 'react'
import {
  AppWindow,
  Binary,
  Braces,
  FileText,
  GitCompare,
  Hash,
  Images,
  KeyRound,
  KeySquare,
  Lock,
  QrCode,
  Regex,
} from 'lucide-react'
import type { ToolDefinition } from './types'

export const toolRegistry: ToolDefinition[] = [
  {
    id: 'json',
    moduleId: 'json',
    name: { zh: 'JSON 格式化', en: 'JSON Formatter' },
    description: {
      zh: '格式化、压缩并校验 JSON，结果支持按层级展开和收起。',
      en: 'Format, minify and validate JSON with a collapsible tree view.',
    },
    keywords: ['json', '格式化', 'format', '压缩', 'minify', '校验', 'validate', '树形', 'tree'],
    icon: Braces,
    component: lazy(() => import('./json/JsonTool')),
    accent: 'lime',
    action: { zh: '开始处理', en: 'Start' },
  },
  {
    id: 'json-diff',
    moduleId: 'json',
    name: { zh: 'JSON 对比', en: 'JSON Diff' },
    description: {
      zh: '粘贴多份 JSON，直接在原文上高亮新增、删除和修改的内容。',
      en: 'Compare multiple JSON documents with inline highlights for additions, removals and changes.',
    },
    keywords: ['json', 'diff', '对比', 'compare', '比较', '差异', 'difference', '高亮', 'highlight'],
    icon: GitCompare,
    component: lazy(() => import('./diff/JsonDiffTool')),
    accent: 'amber',
    action: { zh: '开始对比', en: 'Compare' },
  },
  {
    id: 'image',
    moduleId: 'image',
    name: { zh: '图片压缩与转换', en: 'Image Compressor' },
    description: {
      zh: '批量压缩图片，自由调整尺寸，并在 PNG、JPEG、WebP 间转换。',
      en: 'Batch compress, resize and convert images between PNG, JPEG and WebP.',
    },
    keywords: ['image', '图片', 'image', '压缩', 'compress', '转换', 'convert', '缩放', 'resize', 'png', 'jpeg', 'webp'],
    icon: Images,
    component: lazy(() => import('./image/ImageTool')),
    accent: 'blue',
    action: { zh: '处理图片', en: 'Process' },
  },
  {
    id: 'app-inspector',
    moduleId: 'app',
    name: { zh: 'APP 解析', en: 'APP Inspector' },
    description: {
      zh: '拖入 APK 或 IPA，本地解析应用图标、包名、版本、权限与最低运行版本。',
      en: 'Drop an APK or IPA to locally inspect its icon, package name, version, permissions and minimum OS.',
    },
    keywords: ['apk', 'ipa', 'android', 'ios', 'bundle', 'manifest', 'plist', 'app', '图标', 'icon'],
    icon: AppWindow,
    component: lazy(() => import('./app-parser/AppParserTool')),
    accent: 'amber',
    action: { zh: '选择文件', en: 'Choose file' },
  },
  {
    id: 'barcode',
    moduleId: 'barcode',
    name: { zh: '条码 / 二维码生成', en: 'Barcode & QR Generator' },
    description: {
      zh: '生成二维码和一维条形码，可自定义颜色、码点形状，并在二维码中心叠加图标。',
      en: 'Generate QR codes and 1D barcodes with custom colors, dot styles and an optional center logo.',
    },
    keywords: ['barcode', 'qrcode', '二维码', '条形码', '条码', 'qr', '生成', 'generator', '二维码图标', 'logo', 'code128', 'ean13'],
    icon: QrCode,
    component: lazy(() => import('./barcode/BarcodeTool')),
    accent: 'lime',
    action: { zh: '开始生成', en: 'Generate' },
  },
  {
    id: 'textdiff',
    moduleId: 'code',
    name: { zh: '文本 Diff 对比', en: 'Text Diff' },
    description: {
      zh: '粘贴两段文本，逐行高亮新增、删除与保持的内容，可复制统一 diff 报告。',
      en: 'Compare two text blocks with line-level highlights for additions, removals and unchanged lines.',
    },
    keywords: ['diff', '对比', 'compare', '文本', 'text', '行级', 'line', '差异', '变更', 'change'],
    icon: GitCompare,
    component: lazy(() => import('./textdiff/TextDiffTool')),
    accent: 'amber',
    action: { zh: '开始对比', en: 'Compare' },
  },
  {
    id: 'markdown',
    moduleId: 'code',
    name: { zh: 'Markdown 预览', en: 'Markdown Preview' },
    description: {
      zh: '实时渲染 Markdown，支持标题、代码块、表格、列表与链接，并可导出为 HTML。',
      en: 'Render Markdown in real time with headings, code blocks, tables, lists and links, and export HTML.',
    },
    keywords: ['markdown', 'md', '预览', 'preview', '渲染', 'render', 'html', '文档', 'document'],
    icon: FileText,
    component: lazy(() => import('./markdown/MarkdownTool')),
    accent: 'lime',
    action: { zh: '开始预览', en: 'Preview' },
  },
  {
    id: 'baseconv',
    moduleId: 'code',
    name: { zh: '进制转换', en: 'Base Converter' },
    description: {
      zh: '在二进制、八进制、十进制与十六进制间互转，支持负数与小数。',
      en: 'Convert between binary, octal, decimal and hexadecimal, with negative and fractional values.',
    },
    keywords: ['进制', 'base', '转换', 'convert', '二进制', 'binary', '八进制', 'octal', '十进制', 'decimal', '十六进制', 'hex'],
    icon: Hash,
    component: lazy(() => import('./baseconv/BaseConversionTool')),
    accent: 'blue',
    action: { zh: '开始转换', en: 'Convert' },
  },
  {
    id: 'uuid',
    moduleId: 'code',
    name: { zh: 'UUID 生成器', en: 'UUID Generator' },
    description: {
      zh: '批量生成 v4 UUID，可设置数量、大小写、连字符与前缀/后缀。',
      en: 'Generate v4 UUIDs in bulk with count, casing, hyphen and prefix/suffix options.',
    },
    keywords: ['uuid', 'guid', '生成', 'generate', '唯一标识', 'unique', '随机', 'random'],
    icon: KeyRound,
    component: lazy(() => import('./uuid/UuidTool')),
    accent: 'lime',
    action: { zh: '生成', en: 'Generate' },
  },
  {
    id: 'crypto',
    moduleId: 'code',
    name: { zh: '加密解密', en: 'Encrypt & Decode' },
    description: {
      zh: '本地进行 base64 编解码，以及使用 AES-GCM + PBKDF2 的文本加解密。',
      en: 'Encode/decode base64 and encrypt/decrypt text with AES-GCM + PBKDF2, all in your browser.',
    },
    keywords: ['加密', 'encrypt', '解密', 'decrypt', 'base64', 'aes', 'gcm', '密码', 'password', '加密解密'],
    icon: Lock,
    component: lazy(() => import('./crypto/CryptoTool')),
    accent: 'amber',
    action: { zh: '开始加解密', en: 'Start' },
  },
  {
    id: 'regex',
    moduleId: 'code',
    name: { zh: '正则表达式测试', en: 'Regex Tester' },
    description: {
      zh: '输入正则与文本，实时查看所有匹配、捕获组与位置，支持 g/i/m/s/u/y 选项。',
      en: 'Test a regex against text with live matches, capture groups and positions, plus g/i/m/s/u/y flags.',
    },
    keywords: ['正则', 'regex', '表达式', 'expression', '匹配', 'match', '捕获组', 'capture', '测试', 'test'],
    icon: Regex,
    component: lazy(() => import('./regex/RegexTool')),
    accent: 'blue',
    action: { zh: '开始测试', en: 'Test' },
  },
  {
    id: 'password',
    moduleId: 'code',
    name: { zh: '密码生成器', en: 'Password Generator' },
    description: {
      zh: '用密码学随机源生成强密码，可调长度与字符集，并估算位熵强度。',
      en: 'Generate strong passwords with a cryptographic random source, with length, charset and entropy estimate.',
    },
    keywords: ['密码', 'password', '生成', 'generate', '随机', 'random', '强度', 'strength', '熵', 'entropy'],
    icon: KeySquare,
    component: lazy(() => import('./password/PasswordTool')),
    accent: 'lime',
    action: { zh: '生成', en: 'Generate' },
  },
  {
    id: 'imgbase64',
    moduleId: 'code',
    name: { zh: '图片 base64 互转', en: 'Image ↔ Base64' },
    description: {
      zh: '把图片转成 base64（可含 data URI 前缀）或将 base64 还原为图片，支持复制与下载。',
      en: 'Convert images to base64 (with optional data-URI prefix) or render base64 back to images, with copy and download.',
    },
    keywords: ['图片', 'image', 'base64', '互转', 'convert', 'data uri', '转码', '编码', 'encode'],
    icon: Binary,
    component: lazy(() => import('./imgbase64/ImgBase64Tool')),
    accent: 'blue',
    action: { zh: '开始转换', en: 'Convert' },
  },
]

export function getToolById(id: string | undefined) {
  return toolRegistry.find((tool) => tool.id === id)
}

export function getToolsByModule(moduleId: string) {
  return toolRegistry.filter((tool) => tool.moduleId === moduleId)
}
