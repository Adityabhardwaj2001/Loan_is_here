<?php
declare(strict_types=1);

/**
 * Sends the login OTP by SMS. Returns true when the provider accepted it.
 *
 * Indian SMS needs a DLT-registered sender ID and template. Sign up with a provider
 * (MSG91, 2Factor, Gupshup, Twilio ...), get a DLT-approved OTP template, then fill
 * the provider settings in includes/config.php.
 *
 * The MSG91 call below follows MSG91's OTP API. Check it against your provider's
 * current documentation before going live — providers change their APIs.
 */
function send_otp_sms(string $phone, string $otp): bool {
    $provider = cfg('sms_provider', 'none');

    if ($provider === 'msg91') {
        $url = 'https://control.msg91.com/api/v5/otp?' . http_build_query([
            'template_id' => cfg('msg91_template_id'),
            'mobile'      => '91' . $phone,
            'otp'         => $otp,
        ]);
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_HTTPHEADER     => ['authkey: ' . cfg('msg91_authkey'), 'Content-Type: application/json'],
            CURLOPT_POSTFIELDS     => '{}',
        ]);
        $res = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $json = is_string($res) ? json_decode($res, true) : null;
        if ($code === 200 && ($json['type'] ?? '') === 'success') return true;
        error_log('[LoanIsHere] MSG91 OTP failed: HTTP ' . $code . ' ' . (is_string($res) ? $res : ''));
        return false;
    }

    // 'none': no SMS is sent. Works only together with dev_mode = true.
    return (bool) cfg('dev_mode', false);
}
