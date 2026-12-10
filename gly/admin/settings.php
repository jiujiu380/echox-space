<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $textKeys = ['site_name', 'slogan', 'vip_price_text', 'customer_service', 'service_link', 'mail_from', 'ip_api_url', 'withdraw_rate'];
    foreach ($textKeys as $key) {
        if (array_key_exists($key, $_POST)) {
            set_setting($key, trim((string) $_POST[$key]));
        }
    }
    set_setting('banner_interval', (string) max(2, min(20, (int) ($_POST['banner_interval'] ?? 5))));
    set_setting('quick_text_size', (string) max(10, min(16, (int) ($_POST['quick_text_size'] ?? 12))));
    set_setting('checkin_reward', (string) max(1, min(200, (int) ($_POST['checkin_reward'] ?? 5))));
    set_setting('checkin_bonus', (string) max(0, min(1000, (int) ($_POST['checkin_bonus'] ?? 20))));
    set_setting('invite_reward', (string) max(0, min(1000, (int) ($_POST['invite_reward'] ?? 50))));
    set_setting('invitee_reward', (string) max(0, min(1000, (int) ($_POST['invitee_reward'] ?? 20))));
    set_setting('banner_visible', isset($_POST['banner_visible']) ? '1' : '0');
    set_setting('email_debug', isset($_POST['email_debug']) ? '1' : '0');
    set_setting('ip_api_enabled', isset($_POST['ip_api_enabled']) ? '1' : '0');
    if (array_key_exists('redeem_tips', $_POST)) {
        $lines = array_values(array_filter(array_map('trim', preg_split('/\R/', (string) $_POST['redeem_tips']))));
        set_setting('redeem_tips', json_encode($lines, JSON_UNESCAPED_UNICODE));
    }
    $newKey = trim((string) ($_POST['admin_key'] ?? ''));
    if ($newKey !== '') {
        if (strlen($newKey) < 6) {
            flash('管理密钥至少 6 位，本次未修改', 'error');
        } else {
            set_setting('admin_key_hash', password_hash($newKey, PASSWORD_DEFAULT));
            audit_log('change_admin_key', '修改 App 管理中心密钥');
            flash('管理密钥已更新', 'ok');
        }
    } else {
        flash('设置已保存', 'ok');
    }
    audit_log('update_settings', '更新站点设置');
    header('Location: settings.php');
    exit;
}

$tips = json_decode(setting('redeem_tips', '[]'), true);
if (!is_array($tips)) {
    $tips = [];
}
$uploadWritable = is_writable(GLY_ROOT . '/uploads');
require_once __DIR__ . '/layout.php';
render_header('站点设置', '站点信息、首页、积分与安全设置');
?>
<form method="post">
  <?= csrf_field() ?>
  <div class="grid grid-2">
    <div class="card">
      <div class="card-head"><div><h3>站点信息</h3><p>App 首页、关于页与客服信息</p></div></div>
      <div class="field" style="margin-bottom:12px"><label>站点名称</label><input type="text" name="site_name" value="<?= e(setting('site_name', '回声空间')) ?>"></div>
      <div class="field" style="margin-bottom:12px"><label>站点标语</label><input type="text" name="slogan" value="<?= e(setting('slogan', '')) ?>"></div>
      <div class="form-grid">
        <div class="field"><label>会员价格文案</label><input type="text" name="vip_price_text" value="<?= e(setting('vip_price_text', '39.9')) ?>"><div class="help">显示在「我的」会员条</div></div>
        <div class="field"><label>客服名称</label><input type="text" name="customer_service" value="<?= e(setting('customer_service', '')) ?>"></div>
      </div>
      <div class="field" style="margin-top:12px"><label>客服链接</label><input type="text" name="service_link" value="<?= e(setting('service_link', '')) ?>" placeholder="https://..."></div>
      <div class="note" style="margin-top:12px">站点地址：<strong><?= e(base_url()) ?></strong><br>App 的服务器地址填写到 gly 目录，例如 <?= e(base_url()) ?>。</div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>首页与快捷入口</h3><p>横幅与按钮的全局参数</p></div></div>
      <label class="check" style="margin-bottom:14px"><input type="checkbox" name="banner_visible" <?= setting_bool('banner_visible', true) ? 'checked' : '' ?>> 首页显示幻灯片横幅</label>
      <div class="form-grid">
        <div class="field"><label>切换时长（秒）</label><input type="number" name="banner_interval" min="2" max="20" value="<?= (int) setting('banner_interval', '5') ?>"></div>
        <div class="field"><label>快捷按钮字号</label><input type="number" name="quick_text_size" min="10" max="16" value="<?= (int) setting('quick_text_size', '12') ?>"></div>
      </div>
      <div class="help" style="margin-top:10px">具体图片与按钮内容请到「首页横幅」「快捷按钮」页面编辑。</div>
      <div class="note" style="margin-top:14px">App 每次打开或下拉刷新时，都会读取这里的设置。</div>
    </div>
  </div>

  <div class="grid grid-2" style="margin-top:16px">
    <div class="card">
      <div class="card-head"><div><h3>签到与邀请</h3><p>回声币的发放规则</p></div></div>
      <div class="form-grid">
        <div class="field"><label>每日签到奖励</label><input type="number" name="checkin_reward" min="1" value="<?= (int) setting('checkin_reward', '5') ?>"></div>
        <div class="field"><label>连续 7 天额外奖励</label><input type="number" name="checkin_bonus" min="0" value="<?= (int) setting('checkin_bonus', '20') ?>"></div>
        <div class="field"><label>邀请人奖励</label><input type="number" name="invite_reward" min="0" value="<?= (int) setting('invite_reward', '50') ?>"></div>
        <div class="field"><label>被邀请人奖励</label><input type="number" name="invitee_reward" min="0" value="<?= (int) setting('invitee_reward', '20') ?>"></div>
        <div class="field"><label>回声币提现比例</label><input type="text" name="withdraw_rate" value="<?= e(setting('withdraw_rate', '0.01')) ?>"><div class="help">1 回声币对应的金额，用于展示</div></div>
      </div>
      <div class="field" style="margin-top:12px"><label>卡密兑换温馨提醒（每行一条）</label><textarea name="redeem_tips" style="min-height:110px"><?= e(implode("\n", $tips)) ?></textarea></div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>邮件与接口</h3><p>验证码与 IP 归属地</p></div></div>
      <div class="field" style="margin-bottom:12px"><label>发件邮箱</label><input type="text" name="mail_from" value="<?= e(setting('mail_from', '')) ?>"><div class="help">服务器需支持 mail()；也可后续接入 SMTP。</div></div>
      <label class="check" style="margin-bottom:12px"><input type="checkbox" name="email_debug" <?= setting_bool('email_debug', false) ? 'checked' : '' ?>> 开发模式：接口返回验证码</label>
      <label class="check" style="margin-bottom:12px"><input type="checkbox" name="ip_api_enabled" <?= setting_bool('ip_api_enabled', true) ? 'checked' : '' ?>> 启用 IP 归属地查询</label>
      <div class="field"><label>IP 查询接口</label><input type="text" name="ip_api_url" value="<?= e(setting('ip_api_url', 'https://ipapi.co/{ip}/region/')) ?>"><div class="help">使用 {ip} 作为占位符，返回纯文本省份。</div></div>
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <div class="card-head"><div><h3>安全</h3><p>App 管理中心的三重验证密钥</p></div></div>
    <div class="form-grid">
      <div class="field"><label>新的管理密钥</label><input type="text" name="admin_key" placeholder="留空表示不修改"><div class="help">管理员/审核员在 App 内进入管理中心时使用，至少 6 位。</div></div>
      <div class="field"><label>运行环境</label>
        <div class="kv" style="border:0;padding:0"><span>PHP</span><strong><?= PHP_VERSION ?></strong></div>
        <div class="kv" style="border:0;padding:0"><span>Uploads</span><strong style="color:<?= $uploadWritable ? 'var(--ok)' : 'var(--bad)' ?>"><?= $uploadWritable ? '可写' : '不可写' ?></strong></div>
        <div class="kv" style="border:0;padding:0"><span>配置文件</span><strong class="code">config.php</strong></div>
      </div>
    </div>
    <div class="form-actions"><button class="btn btn-primary" type="submit">保存全部设置</button></div>
  </div>
</form>
<?php render_footer(); ?>
