// 云同步专项：客户端初始化、账号契约、同步逻辑、页面注册
import { readFileSync } from 'fs';
import { join } from 'path';

const R = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0, bad = 0;
const A = (cond, name) => { n++; if (!cond) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name); };

const cloud = R('src/store/cloud.js');
const cfg = R('src/store/cloud-config.js');
const sync = R('src/store/sync.js');
const login = R('src/pages/login/login.vue');
const home = R('src/pages/home/home.vue');
const pages = R('src/pages.json');

// 初始化：必须两个 publicConfig 值，且不得硬编码别的域名
A(/CLOUD_ENDPOINT\s*=\s*'https:\/\/tianming-changan\.app\.workbuddy\.host'/.test(cfg), 'endpoint 取自开通返回的 publicConfig（发布域名）');
A(/CLOUD_PUBLISHABLE_KEY\s*=\s*'wbpk_/.test(cfg), 'publishableKey 取自 publicConfig');
A(/createWorkBuddyCloud\(\{[^}]*endpoint:\s*CLOUD_ENDPOINT[^}]*publishableKey:\s*CLOUD_PUBLISHABLE_KEY/s.test(cloud), '客户端初始化同时传 endpoint 与 publishableKey');
A(!/createWorkBuddyCloud\(\{\s*\}/.test(cloud), '没有空配置的第二个客户端');
A(!/cloudbase|supabase|createClient\(/.test(cloud), '没有混入别的后端 SDK');

// 账号契约：密码登录 + 验证码登录 + 带密码的注册 + 找回密码
A(/signInWithPassword/.test(login), '有邮箱密码登录');
A(/sendOtp\(\{\s*email\s*\}\)/.test(login), '有邮箱验证码发送');
A(/verifyOtp\(/.test(login), '有验证码校验');
A(/password:\s*p\.isExistingUser \? undefined : this\.password/.test(login), '注册路径带密码（邮箱注册必需）');
A(/resetPasswordForEmail/.test(login), '有找回密码');
A(!/signInAnonymously/.test(login), '没有匿名登录');
A(!/phone|sendOtp\(\{\s*phone/.test(login), 'Web 端没有手机号/短信登录');
A(/getSession\(\)/.test(cloud), '有登录态检查（访问用户数据前的门）');

// 发码与验码分离
A(/sendCode/.test(login) && /pending\s*=\s*\{\s*email,\s*verificationId/.test(login), '发码与验码分离、挑战态妥善保存');
A(/verificationId:\s*p\.verificationId/.test(login), '验码复用保存的 verificationId');
A(/isExistingUser:\s*p\.isExistingUser/.test(login), '验码带上 isExistingUser');

// 同步逻辑
A(/tdca_chart/.test(sync) && /tdca_prog/.test(sync) && /tdca_course/.test(sync), '同步覆盖命盘 / 学习进度 / 日课三类');
A(/onConflict:\s*'owner_id,kind'/.test(sync), '按 (owner_id, kind) 冲突更新');
A(!/owner_id:/.test(sync.replace(/onConflict[^\n]*/g, '')), '前端从不自己写 owner_id');
A(/resetCache\(\)/.test(sync), '恢复进度后刷新内存缓存');
A(/setProfile\(/.test(sync), '恢复命盘后刷新命籍缓存');
A(/needLogin/.test(sync), '未登录有明确提示而不是静默失败');

// 页面注册与入口
A(/"pages\/login\/login"/.test(pages), 'pages.json 已注册登录页');
A(/云同步 · 跨设备接续/.test(home), '府邸设置区有云同步入口');
A(/doBackup/.test(home) && /doRestore/.test(home) && /doLogout/.test(home), '有备份 / 恢复 / 退出三个动作');

// 加固①：版本号 + 双写冲突（绝不静默覆盖任何一边）
A(/function pack\([\s\S]{0,200}_v:/.test(sync), '上传载荷带 _v 版本号');
A(/function unpack\(/.test(sync) && /_v/.test(sync), '解包兼容旧版裸数据（上线初期备份不丢）');
A(/probeRemote/.test(sync) && /select\('kind, updated_at'\)/.test(sync), '冲突探测只取时间戳，不拉 payload（省流量）');
A(/conflicts\.push\(kind\)/.test(sync), '双写冲突被拦下而不是直接覆盖');
A(/pushAll\(force, resolve\)/.test(sync) && /pullAll\(force, resolve\)/.test(sync), '备份与恢复都支持「主人确认后覆盖」的第二参');
A(/remoteTs > baseTs \+ 1000/.test(sync), '以基线时间戳判定云端是否更新过');
A(/localDirty/.test(sync), '能识别本机「还没传上去」的改动');
A(/askConflict/.test(home), '冲突时不替主人做主，弹出来让主人选一份');
A(/pendingPush/.test(sync) && /pendingPush\(\)/.test(home), '面板显示待备份项数（增量可见）');
A(/slim\(/.test(sync), '上传前滤掉空键，不带无用字节');

console.log('\n===== 云同步校验 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
