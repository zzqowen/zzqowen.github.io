// Android 权限映射（中英双语），以 android.permission.* 常见项为主
// 条目按 Google AOSP 官方常量归纳，覆盖绝大多数应用会声明的权限
// category 为 i18n key（app.permCat.<category>），由 UI 按当前语言渲染

export type PermissionCategory =
  | 'privacy'
  | 'network'
  | 'storage'
  | 'location'
  | 'comms'
  | 'sensor'
  | 'device'
  | 'media'
  | 'payment'
  | 'other'

export interface PermissionInfo {
  cn: string
  en: string
  category: PermissionCategory
}

export const PERMISSIONS_I18N: Record<string, PermissionInfo> = {
  // ====== 网络 ======
  'android.permission.INTERNET': { cn: '网络访问', en: 'Internet access', category: 'network' },
  'android.permission.ACCESS_NETWORK_STATE': { cn: '查看网络状态', en: 'View network state', category: 'network' },
  'android.permission.ACCESS_WIFI_STATE': { cn: '查看 Wi-Fi 状态', en: 'View Wi-Fi state', category: 'network' },
  'android.permission.CHANGE_WIFI_STATE': { cn: '修改 Wi-Fi 状态', en: 'Change Wi-Fi state', category: 'network' },
  'android.permission.CHANGE_WIFI_MULTICAST_STATE': { cn: 'Wi-Fi 组播', en: 'Change Wi-Fi multicast state', category: 'network' },
  'android.permission.CHANGE_NETWORK_STATE': { cn: '修改网络状态', en: 'Change network state', category: 'network' },
  'android.permission.ACCESS_BLUETOOTH_STATE': { cn: '查看蓝牙状态', en: 'View Bluetooth state', category: 'network' },
  'android.permission.BLUETOOTH': { cn: '蓝牙配对', en: 'Use Bluetooth', category: 'network' },
  'android.permission.BLUETOOTH_ADMIN': { cn: '蓝牙管理', en: 'Manage Bluetooth', category: 'network' },
  'android.permission.BLUETOOTH_CONNECT': { cn: '蓝牙连接', en: 'Connect to Bluetooth', category: 'network' },
  'android.permission.BLUETOOTH_SCAN': { cn: '扫描蓝牙设备', en: 'Scan for Bluetooth devices', category: 'network' },
  'android.permission.BLUETOOTH_ADVERTISE': { cn: '蓝牙广播', en: 'Advertise via Bluetooth', category: 'network' },
  'android.permission.BLUETOOTH_SHARE': { cn: '共享蓝牙数据', en: 'Share data over Bluetooth', category: 'network' },
  'android.permission.NEARBY_WIFI_DEVICES': { cn: '附近 Wi-Fi 设备', en: 'Nearby Wi-Fi devices', category: 'network' },
  'android.permission.NEARBY_DEVICES': { cn: '附近设备', en: 'Nearby devices', category: 'network' },
  'android.permission.NFC': { cn: 'NFC 读取', en: 'Use NFC', category: 'network' },
  'android.permission.NFC_TRANSACTION_EVENT': { cn: 'NFC 交易事件', en: 'NFC transaction events', category: 'network' },
  'android.permission.ACCESS_LOCATION': { cn: '访问位置服务', en: 'Access location services', category: 'network' },

  // ====== 隐私 / 个人信息 ======
  'android.permission.READ_CONTACTS': { cn: '读取通讯录', en: 'Read contacts', category: 'privacy' },
  'android.permission.WRITE_CONTACTS': { cn: '写入通讯录', en: 'Write contacts', category: 'privacy' },
  'android.permission.GET_ACCOUNTS': { cn: '获取账号信息', en: 'Read account list', category: 'privacy' },
  'android.permission.MANAGE_ACCOUNTS': { cn: '管理账号', en: 'Manage accounts', category: 'privacy' },
  'android.permission.READ_PROFILE': { cn: '读取个人资料', en: 'Read profile', category: 'privacy' },
  'android.permission.CAMERA': { cn: '使用摄像头', en: 'Use camera', category: 'privacy' },
  'android.permission.RECORD_AUDIO': { cn: '录音', en: 'Record audio', category: 'privacy' },
  'android.permission.READ_SMS': { cn: '读取短信', en: 'Read SMS', category: 'privacy' },
  'android.permission.SEND_SMS': { cn: '发送短信', en: 'Send SMS', category: 'privacy' },
  'android.permission.RECEIVE_SMS': { cn: '接收短信', en: 'Receive SMS', category: 'privacy' },
  'android.permission.RECEIVE_MMS': { cn: '接收彩信', en: 'Receive MMS', category: 'privacy' },
  'android.permission.RECEIVE_WAP_PUSH': { cn: '接收 WAP Push', en: 'Receive WAP push', category: 'privacy' },
  'android.permission.READ_PHONE_STATE': { cn: '读取手机状态（IMEI 等）', en: 'Read phone state (IMEI, etc.)', category: 'privacy' },
  'android.permission.READ_PHONE_NUMBERS': { cn: '读取本机手机号', en: 'Read phone number', category: 'privacy' },
  'android.permission.READ_CALL_LOG': { cn: '读取通话记录', en: 'Read call log', category: 'privacy' },
  'android.permission.WRITE_CALL_LOG': { cn: '写入通话记录', en: 'Write call log', category: 'privacy' },
  'android.permission.READ_PRIVILEGED_PHONE_STATE': { cn: '读取特权手机状态', en: 'Read privileged phone state', category: 'privacy' },
  'android.permission.CALL_PHONE': { cn: '直接拨打电话', en: 'Make phone calls', category: 'privacy' },
  'android.permission.PROCESS_OUTGOING_CALLS': { cn: '处理外拨通话', en: 'Process outgoing calls', category: 'privacy' },
  'android.permission.ADD_VOICEMAIL': { cn: '添加语音邮件', en: 'Add voicemail', category: 'privacy' },
  'android.permission.ANSWER_PHONE_CALLS': { cn: '接听来电', en: 'Answer phone calls', category: 'privacy' },
  'android.permission.USE_SIP': { cn: '使用 SIP 服务', en: 'Use SIP services', category: 'privacy' },
  'android.permission.READ_SOCIAL_STREAM': { cn: '读取社交流', en: 'Read social stream', category: 'privacy' },
  'android.permission.READ_SOCIAL_STATE': { cn: '读取社交状态', en: 'Read social state', category: 'privacy' },
  'android.permission.WRITE_SOCIAL_STREAM': { cn: '写入社交流', en: 'Write social stream', category: 'privacy' },

  // ====== 位置 ======
  'android.permission.ACCESS_FINE_LOCATION': { cn: '精确定位', en: 'Precise location', category: 'location' },
  'android.permission.ACCESS_COARSE_LOCATION': { cn: '大致定位', en: 'Approximate location', category: 'location' },
  'android.permission.ACCESS_BACKGROUND_LOCATION': { cn: '后台持续定位', en: 'Background location', category: 'location' },
  'android.permission.ACCESS_MEDIA_LOCATION': { cn: '读取照片位置信息', en: 'Read photo location', category: 'location' },
  'android.permission.ACCESS_LOCATION_EXTRA_COMMANDS': { cn: '位置额外命令', en: 'Location extra commands', category: 'location' },

  // ====== 存储 / 媒体 ======
  'android.permission.READ_EXTERNAL_STORAGE': { cn: '读取外部存储', en: 'Read external storage', category: 'storage' },
  'android.permission.WRITE_EXTERNAL_STORAGE': { cn: '写入外部存储', en: 'Write external storage', category: 'storage' },
  'android.permission.MANAGE_EXTERNAL_STORAGE': { cn: '管理所有文件', en: 'Manage all files', category: 'storage' },
  'android.permission.WRITE_HISTORY_BOOKMARKS': { cn: '写入历史书签', en: 'Write history & bookmarks', category: 'storage' },
  'android.permission.READ_MEDIA_IMAGES': { cn: '读取图片', en: 'Read images', category: 'media' },
  'android.permission.READ_MEDIA_VIDEO': { cn: '读取视频', en: 'Read videos', category: 'media' },
  'android.permission.READ_MEDIA_AUDIO': { cn: '读取音频', en: 'Read audio files', category: 'media' },
  'android.permission.WRITE_MEDIA_IMAGES': { cn: '写入图片', en: 'Write images', category: 'media' },
  'android.permission.WRITE_MEDIA_VIDEO': { cn: '写入视频', en: 'Write videos', category: 'media' },

  // ====== 通知 / 前台服务 / 设备 ======
  'android.permission.POST_NOTIFICATIONS': { cn: '发送通知', en: 'Post notifications', category: 'device' },
  'android.permission.FOREGROUND_SERVICE': { cn: '前台服务', en: 'Foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_SPECIAL_USE': { cn: '特殊用途前台服务', en: 'Special-use foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_DATA_SYNC': { cn: '数据同步前台服务', en: 'Data-sync foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE': { cn: '连接设备前台服务', en: 'Connected-device foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK': { cn: '媒体播放前台服务', en: 'Media-playback foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION': { cn: '屏幕录制前台服务', en: 'Media-projection foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_MICROPHONE': { cn: '麦克风前台服务', en: 'Microphone foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_CAMERA': { cn: '摄像头前台服务', en: 'Camera foreground service', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_LOCATION': { cn: '定位前台服务', en: 'Location foreground service', category: 'device' },
  'android.permission.SCHEDULE_EXACT_ALARM': { cn: '精确闹钟', en: 'Exact alarms', category: 'device' },
  'android.permission.USE_EXACT_ALARM': { cn: '精确闹钟（兼容）', en: 'Exact alarms (compat)', category: 'device' },
  'android.permission.RECEIVE_BOOT_COMPLETED': { cn: '开机自启动', en: 'Start on boot', category: 'device' },
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS': { cn: '忽略电池优化', en: 'Ignore battery optimizations', category: 'device' },
  'android.permission.KILL_BACKGROUND_PROCESSES': { cn: '结束后台进程', en: 'Kill background processes', category: 'device' },
  'android.permission.SET_ALARM': { cn: '设置闹钟', en: 'Set alarms', category: 'device' },
  'android.permission.VIBRATE': { cn: '震动', en: 'Vibrate', category: 'device' },
  'android.permission.VIBRATOR': { cn: '震动（兼容）', en: 'Vibrate (compat)', category: 'device' },
  'android.permission.VIBRATOR_MANAGER': { cn: '震动管理', en: 'Vibrator manager', category: 'device' },
  'android.permission.WAKE_LOCK': { cn: '保持唤醒', en: 'Keep awake', category: 'device' },
  'android.permission.DISABLE_KEYGUARD': { cn: '停用锁屏', en: 'Disable keyguard', category: 'device' },
  'android.permission.ACCESS_NOTIFICATION_POLICY': { cn: '勿扰模式访问', en: 'Access Do Not Disturb', category: 'device' },
  'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE': { cn: '监听通知', en: 'Listen to notifications', category: 'device' },
  'android.permission.PACKAGE_USAGE_STATS': { cn: '查看应用使用情况', en: 'View app usage', category: 'device' },
  'android.permission.REQUEST_INSTALL_PACKAGES': { cn: '请求安装未知来源应用', en: 'Install unknown apps', category: 'device' },
  'android.permission.DELETE_PACKAGES': { cn: '卸载应用', en: 'Uninstall apps', category: 'device' },
  'android.permission.REQUEST_DELETE_PACKAGES': { cn: '请求卸载应用', en: 'Request uninstall apps', category: 'device' },
  'android.permission.UPDATE_PACKAGES': { cn: '更新应用', en: 'Update apps', category: 'device' },
  'android.permission.REQUEST_BIND_ACCESSIBILITY_SERVICE': { cn: '请求绑定无障碍服务', en: 'Bind accessibility service', category: 'device' },
  'android.permission.SYSTEM_ALERT_WINDOW': { cn: '悬浮窗', en: 'Draw over other apps', category: 'device' },
  'android.permission.TYPE_APPLICATION_OVERLAY': { cn: '悬浮窗（兼容）', en: 'Overlay (compat)', category: 'device' },
  'android.permission.WRITE_SETTINGS': { cn: '修改系统设置', en: 'Modify system settings', category: 'device' },
  'android.permission.USE_FULL_SCREEN_INTENT': { cn: '全屏弹窗（通知悬浮）', en: 'Full-screen notifications', category: 'device' },
  'android.permission.CHANGE_CONFIGURATION': { cn: '更改系统配置', en: 'Change system configuration', category: 'device' },
  'android.permission.MODIFY_AUDIO_SETTINGS': { cn: '修改音频设置', en: 'Modify audio settings', category: 'device' },
  'android.permission.FLASHLIGHT': { cn: '使用闪光灯', en: 'Use flashlight', category: 'device' },
  'android.permission.SET_WALLPAPER': { cn: '设置壁纸', en: 'Set wallpaper', category: 'device' },
  'android.permission.SET_WALLPAPER_COMPONENT': { cn: '设置壁纸组件', en: 'Set wallpaper component', category: 'device' },
  'android.permission.SET_ORIENTATION': { cn: '设置屏幕方向', en: 'Set screen orientation', category: 'device' },
  'android.permission.SET_ANIMATION_SCALE': { cn: '设置动画缩放', en: 'Set animation scale', category: 'device' },
  'android.permission.SET_TIME': { cn: '设置时间', en: 'Set time', category: 'device' },
  'android.permission.SET_TIME_ZONE': { cn: '设置时区', en: 'Set time zone', category: 'device' },
  'android.permission.SET_PROCESS_LIMIT': { cn: '设置进程限制', en: 'Set process limit', category: 'device' },
  'android.permission.SET_PREFERRED_APPLICATIONS': { cn: '设置首选应用', en: 'Set preferred apps', category: 'device' },
  'android.permission.SET_ACTIVITY_WATCHER': { cn: '设置活动监视', en: 'Set activity watcher', category: 'device' },
  'android.permission.REBOOT': { cn: '重启设备', en: 'Reboot device', category: 'device' },
  'android.permission.LOCK_DEVICE': { cn: '锁定设备', en: 'Lock device', category: 'device' },
  'android.permission.BACKUP': { cn: '备份应用数据', en: 'Back up app data', category: 'device' },
  'android.permission.FORCE_BACKUP': { cn: '强制备份', en: 'Force backup', category: 'device' },
  'android.permission.CLEAR_APP_CACHE': { cn: '清除应用缓存', en: 'Clear app cache', category: 'device' },
  'android.permission.CLEAR_APP_DATA': { cn: '清除应用数据', en: 'Clear app data', category: 'device' },
  'android.permission.GET_TASKS': { cn: '查看任务', en: 'View tasks', category: 'device' },
  'android.permission.RESTART_PACKAGES': { cn: '重启应用', en: 'Restart packages', category: 'device' },
  'android.permission.BROADCAST_STICKY': { cn: '发送粘性广播', en: 'Send sticky broadcasts', category: 'device' },
  'android.permission.BROADCAST_PACKAGE_REMOVED': { cn: '广播包已移除', en: 'Broadcast package removed', category: 'device' },
  'android.permission.QUERY_ALL_PACKAGES': { cn: '查询所有应用', en: 'Query all packages', category: 'device' },
  'android.permission.INSTALL_SHORTCUT': { cn: '创建快捷方式', en: 'Install shortcuts', category: 'device' },
  'android.permission.READ_LOGS': { cn: '读取系统日志', en: 'Read system logs', category: 'device' },
  'android.permission.READ_INPUT_STATE': { cn: '读取输入状态', en: 'Read input state', category: 'device' },
  'android.permission.READ_FRAME_BUFFER': { cn: '读取帧缓冲', en: 'Read frame buffer', category: 'device' },
  'android.permission.DIAGNOSTIC': { cn: '诊断', en: 'Diagnostic', category: 'device' },
  'android.permission.DUMP': { cn: '转储', en: 'Dump', category: 'device' },
  'android.permission.VERIFY_PKG': { cn: '校验应用签名', en: 'Verify package signatures', category: 'device' },
  'android.permission.INTERACT_ACROSS_USERS': { cn: '跨用户交互', en: 'Interact across users', category: 'device' },
  'android.permission.INTERACT_ACROSS_USERS_FULL': { cn: '完全跨用户交互', en: 'Full cross-user interaction', category: 'device' },
  'android.permission.ACCESS_DOWNLOAD_MANAGER': { cn: '查看下载内容', en: 'Access download manager', category: 'device' },
  'android.permission.UPDATE_DEVICE_STATISTICS': { cn: '更新设备统计', en: 'Update device statistics', category: 'device' },
  'android.permission.WRITE_GSERVICES': { cn: '写入 Google 服务', en: 'Write Google services', category: 'device' },
  'android.permission.WRITE_SYNC_SETTINGS': { cn: '写入同步设置', en: 'Write sync settings', category: 'device' },
  'android.permission.READ_SYNC_SETTINGS': { cn: '读取同步设置', en: 'Read sync settings', category: 'device' },
  'android.permission.HARDWARE_TEST': { cn: '硬件测试', en: 'Hardware test', category: 'device' },
  'android.permission.CONFIGURE_WIFI_NETWORKS': { cn: '配置 Wi-Fi 网络', en: 'Configure Wi-Fi networks', category: 'network' },

  // ====== 传感器 / 生物识别 ======
  'android.permission.BODY_SENSORS': { cn: '身体传感器（心率等）', en: 'Body sensors (heart rate, etc.)', category: 'sensor' },
  'android.permission.BODY_SENSORS_BACKGROUND': { cn: '后台身体传感器', en: 'Background body sensors', category: 'sensor' },
  'android.permission.ACTIVITY_RECOGNITION': { cn: '识别用户活动', en: 'Recognize user activity', category: 'sensor' },
  'android.permission.USE_FINGERPRINT': { cn: '使用指纹', en: 'Use fingerprint', category: 'privacy' },
  'android.permission.USE_BIOMETRIC': { cn: '使用生物识别', en: 'Use biometrics', category: 'privacy' },
  'android.permission.USE_FACE': { cn: '使用面部识别', en: 'Use face recognition', category: 'privacy' },

  // ====== 其他常见标准权限 ======
  'android.permission.CLOSE_SYSTEM_DIALOGS': { cn: '关闭系统对话框', en: 'Close system dialogs', category: 'device' },
  'android.permission.EXPAND_STATUS_BAR': { cn: '展开状态栏', en: 'Expand status bar', category: 'device' },
  'android.permission.STATUS_BAR': { cn: '状态栏', en: 'Status bar', category: 'device' },
  'android.permission.MODIFY_PHONE_STATE': { cn: '修改手机状态', en: 'Modify phone state', category: 'privacy' },
  'android.permission.MOUNT_UNMOUNT_FILESYSTEMS': { cn: '挂载 / 卸载文件系统', en: 'Mount / unmount filesystems', category: 'storage' },
  'android.permission.MOUNT_FORMAT_FILESYSTEMS': { cn: '格式化外部存储', en: 'Format external storage', category: 'storage' },
  'android.permission.MANAGE_DOCUMENTS': { cn: '管理文档', en: 'Manage documents', category: 'storage' },
  'android.permission.MANAGE_APP_TOKENS': { cn: '管理应用令牌', en: 'Manage app tokens', category: 'device' },
  'android.permission.GET_INSTALLED_PACKAGES': { cn: '获取已安装应用', en: 'Get installed packages', category: 'device' },
  'android.permission.CLEAR_APP_USER_DATA': { cn: '清除应用用户数据', en: 'Clear app user data', category: 'device' },
  'android.permission.ACCESS_CHECKIN_PROPERTIES': { cn: '读取检查属性', en: 'Access check-in properties', category: 'device' },
  'android.permission.SET_ACCOUNT_LIST': { cn: '设置账号列表', en: 'Set account list', category: 'privacy' },
  'android.permission.WRITE_SECURE_SETTINGS': { cn: '修改安全设置', en: 'Modify secure settings', category: 'device' },
  'android.permission.GRANT_RUNTIME_PERMISSIONS': { cn: '授予运行时权限', en: 'Grant runtime permissions', category: 'device' },
  'android.permission.INSTALL_PACKAGES': { cn: '安装应用', en: 'Install packages', category: 'device' },
  'android.permission.INSTALL_LOCATION_PROVIDER': { cn: '安装定位提供者', en: 'Install location provider', category: 'location' },
  'android.permission.CHANGE_COMPONENT_ENABLED_STATE': { cn: '修改组件启用状态', en: 'Change component enabled state', category: 'device' },
  'android.permission.FORCE_STOP_PACKAGES': { cn: '强制停止应用', en: 'Force stop apps', category: 'device' },
  'android.permission.RETRIEVE_WINDOW_DATA': { cn: '读取窗口数据', en: 'Retrieve window data', category: 'device' },
  'android.permission.PREVENT_SNAPSHOT': { cn: '防止截图', en: 'Prevent screenshot', category: 'device' },
  'android.permission.RECEIVE_EMERGENCY_BROADCAST': { cn: '接收紧急广播', en: 'Receive emergency broadcast', category: 'comms' },
  'android.permission.CAPTURE_VIDEO_OUTPUT': { cn: '截取视频输出', en: 'Capture video output', category: 'media' },
  'android.permission.CAPTURE_AUDIO_OUTPUT': { cn: '截取音频输出', en: 'Capture audio output', category: 'privacy' },
  'android.permission.SET_SCREEN_TIMEOUT': { cn: '设置息屏超时', en: 'Set screen timeout', category: 'device' },
  'android.permission.BLUETOOTH_STACK': { cn: '蓝牙协议栈', en: 'Bluetooth stack', category: 'network' },
  'android.permission.BLUETOOTH_PRIVILEGED': { cn: '特权蓝牙', en: 'Privileged Bluetooth', category: 'network' },
  'android.permission.ACCESS_SURFACE_FLOINGER': { cn: '触摸输入（兼容）', en: 'Touch input (compat)', category: 'device' },
  'android.permission.INJECT_EVENTS': { cn: '注入输入事件', en: 'Inject input events', category: 'device' },
  'android.permission.MONITOR': { cn: '监控', en: 'Monitor', category: 'device' },
  'android.permission.MANAGE_ACTIVITY_TASKS': { cn: '管理活动任务', en: 'Manage activity tasks', category: 'device' },
  'android.permission.CHANGE_CACHE_PARTITION_SIZE': { cn: '修改缓存分区大小', en: 'Change cache partition size', category: 'storage' },
  'android.permission.ACCESS_MOCK_LOCATION': { cn: '模拟位置（已废弃）', en: 'Mock location (deprecated)', category: 'location' },
  'android.permission.LOCATION_HARDWARE': { cn: '访问定位硬件', en: 'Access location hardware', category: 'location' },
  'android.permission.NETWORK': { cn: '网络', en: 'Network', category: 'network' },

  // ====== 媒体 / 屏幕采集（Android 13+ 及以后） ======
  'android.permission.READ_MEDIA_VISUAL_USER_SELECTED': { cn: '访问用户选择的照片和视频', en: 'Access user-selected photos and videos', category: 'media' },
  'android.permission.MANAGE_MEDIA_PROJECTION': { cn: '管理屏幕投射', en: 'Manage media projection', category: 'media' },
  'android.permission.PROJECT_MEDIA': { cn: '投射媒体', en: 'Project media', category: 'media' },
  'android.permission.MEDIA_CONTENT_CONTROL': { cn: '控制媒体内容', en: 'Control media content', category: 'media' },
  'android.permission.CAPTURE_AUDIO_HOTWORD': { cn: '热词语音捕获', en: 'Capture hotword audio', category: 'media' },
  'android.permission.CAPTURE_MEDIA_OUTPUT': { cn: '捕获媒体输出', en: 'Capture media output', category: 'media' },
  'android.permission.CAPTURE_SECURE_VIDEO_OUTPUT': { cn: '捕获安全视频输出', en: 'Capture secure video output', category: 'media' },
  'android.permission.RECORD_BACKGROUND_AUDIO': { cn: '后台录音', en: 'Record audio in background', category: 'media' },
  'android.permission.DETECT_SCREEN_CAPTURE': { cn: '检测截屏', en: 'Detect screen capture', category: 'media' },
  'android.permission.DETECT_SCREEN_RECORDING': { cn: '检测录屏', en: 'Detect screen recording', category: 'media' },

  // ====== 传感器 ======
  'android.permission.HIGH_SAMPLING_RATE_SENSORS': { cn: '高频传感器采样', en: 'High sampling rate sensors', category: 'sensor' },

  // ====== 通知 / 设备 ======
  'android.permission.POST_PROMOTED_NOTIFICATIONS': { cn: '发送推广通知', en: 'Post promoted notifications', category: 'device' },
  'android.permission.RUN_USER_INITIATED_JOBS': { cn: '运行用户触发的任务', en: 'Run user-initiated jobs', category: 'device' },
  'android.permission.FOREGROUND_SERVICE_SYSTEM_EXEMPTED': { cn: '系统豁免前台服务', en: 'System-exempted foreground service', category: 'device' },
  'android.permission.TRANSMIT_IR': { cn: '使用红外发射器', en: 'Transmit infrared', category: 'device' },
  'android.permission.ASSOCIATE_COMPANION_DEVICES': { cn: '关联伴侣设备', en: 'Associate companion devices', category: 'device' },
  'android.permission.REQUEST_COMPANION_RUN_IN_BACKGROUND': { cn: '伴侣应用后台运行', en: 'Companion app run in background', category: 'device' },
  'android.permission.REQUEST_COMPANION_PROFILE_WATCH': { cn: '配置伴侣手表', en: 'Companion watch profile', category: 'device' },

  // ====== 账户 / 凭据 ======
  'android.permission.USE_CREDENTIALS': { cn: '使用账户凭据（已废弃）', en: 'Use account credentials (deprecated)', category: 'privacy' },
  'android.permission.MANAGE_CREDENTIALS': { cn: '管理凭据', en: 'Manage credentials', category: 'privacy' },
  'android.permission.CREDENTIAL_MANAGER_QUERY_CANDIDATE_CREDENTIALS': { cn: '查询候选凭据', en: 'Query candidate credentials', category: 'privacy' },
  'android.permission.CREDENTIAL_MANAGER_SET_ALLOWED_PROVIDERS': { cn: '设置允许的凭据提供方', en: 'Set allowed credential providers', category: 'privacy' },
  'android.permission.ACCOUNT_MANAGER': { cn: '账户管理', en: 'Account manager', category: 'privacy' },
  'android.permission.AUTHENTICATE_ACCOUNTS': { cn: '账户认证（已废弃）', en: 'Authenticate accounts (deprecated)', category: 'privacy' },
  'android.permission.GET_ACCOUNTS_PRIVILEGED': { cn: '特权读取账户', en: 'Read accounts (privileged)', category: 'privacy' },

  // ====== 通话 / 短信 ======
  'android.permission.READ_BASIC_PHONE_STATE': { cn: '读取基础电话状态', en: 'Read basic phone state', category: 'comms' },
  'android.permission.READ_PRECISE_PHONE_STATE': { cn: '读取精确电话状态', en: 'Read precise phone state', category: 'comms' },
  'android.permission.USE_ICC_AUTH_WITH_DEVICE_IDENTIFIER': { cn: '使用设备标识进行 ICC 认证', en: 'ICC auth with device identifier', category: 'comms' },
  'android.permission.ACCEPT_HANDOVER': { cn: '接受通话转接', en: 'Accept call handover', category: 'comms' },
  'android.permission.MANAGE_OWN_CALLS': { cn: '管理自身通话', en: 'Manage own calls', category: 'comms' },
  'android.permission.CALL_COMPANION_APP': { cn: '通话伴侣应用', en: 'Call companion app', category: 'comms' },
  'android.permission.SEND_RESPOND_VIA_MESSAGE': { cn: '通过消息快捷回复', en: 'Respond via message', category: 'comms' },
  'android.permission.READ_CELL_BROADCASTS': { cn: '读取小区广播', en: 'Read cell broadcasts', category: 'comms' },

  // ====== 网络 / 广告服务 ======
  'android.permission.ACCESS_LOCAL_NETWORK': { cn: '访问本地网络', en: 'Access local network', category: 'network' },
  'android.permission.TETHER_PRIVILEGED': { cn: '特权网络共享', en: 'Privileged tethering', category: 'network' },
  'android.permission.ACCESS_ADSERVICES_AD_ID': { cn: '访问广告 ID', en: 'Access advertising ID', category: 'privacy' },
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION': { cn: '广告归因', en: 'Ad attribution', category: 'privacy' },
  'android.permission.ACCESS_ADSERVICES_TOPICS': { cn: '广告主题', en: 'Ad topics', category: 'privacy' },
  'com.google.android.gms.permission.AD_ID': { cn: 'Google 广告 ID', en: 'Google advertising ID', category: 'privacy' },
  'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE': { cn: '安装来源归因', en: 'Install referrer service', category: 'privacy' },
  'com.google.android.c2dm.permission.RECEIVE': { cn: '接收推送消息（GCM/FCM）', en: 'Receive push messages (GCM/FCM)', category: 'network' },

  // ====== 支付 / 应用商店 ======
  'android.permission.BILLING': { cn: '应用内结算（旧）', en: 'In-app billing (legacy)', category: 'payment' },
  'com.android.vending.BILLING': { cn: '应用内购买', en: 'In-app purchases', category: 'payment' },
  'com.android.vending.CHECK_LICENSE': { cn: '检查应用许可', en: 'Check license', category: 'payment' },

  // ====== 应用签名 / 自定义权限占位 ======
  'android.permission.SIGNATURE': { cn: '同签名应用可见', en: 'Same-signature visibility', category: 'other' },
}

export function translatePermission(permission: string): PermissionInfo {
  const direct = PERMISSIONS_I18N[permission]
  if (direct) return direct
  // 系统权限但未收录：通用说明，原始名称由 UI 的等宽行展示
  if (permission.startsWith('android.permission.')) {
    return { cn: '系统权限', en: 'System permission', category: 'other' }
  }
  // 应用 / 厂商自定义权限：由应用自行声明，官方无统一释义
  return { cn: '自定义权限', en: 'Custom permission', category: 'other' }
}
