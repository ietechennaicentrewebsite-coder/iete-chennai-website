<?php
/* IETE Chennai Centre - website inauguration switch.
   GET  -> {"launched":true|false,"at":"..."}
   POST key=...&action=inaugurate  -> opens the website for every visitor
   POST key=...&action=reset       -> puts the curtain back (for rehearsals)
   Only the SHA-256 of the ceremony key is stored here, so the key itself is
   never in the repository. */
declare(strict_types=1);
date_default_timezone_set('Asia/Kolkata');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('X-Robots-Tag: noindex');

const KEY_SHA256 = '278b40714d5339ea74a6e0de060495e8c7e5788d06734bd6d006820aac026245';

/* The flag is kept outside public_html first, so a Git redeploy can never wipe it. */
function flag_paths(): array {
    return [dirname(__DIR__, 2) . '/iete-website-inaugurated.flag', __DIR__ . '/inaugurated.flag'];
}
function launched_at(): ?string {
    foreach (flag_paths() as $p) {
        if (@is_file($p)) {
            $t = trim((string)@file_get_contents($p));
            return $t !== '' ? $t : date('c', (int)@filemtime($p));
        }
    }
    return null;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $key    = (string)($_POST['key'] ?? '');
    $action = (string)($_POST['action'] ?? '');
    if (!hash_equals(KEY_SHA256, hash('sha256', $key))) {
        usleep(600000);
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'wrong key']);
        exit;
    }
    if ($action === 'inaugurate') {
        $at = launched_at() ?? date('c');
        $ok = false;
        foreach (flag_paths() as $p) {
            if (@file_put_contents($p, $at) !== false) { $ok = true; break; }
        }
        echo json_encode(['ok' => $ok, 'launched' => $ok, 'at' => $at]);
        exit;
    }
    if ($action === 'reset') {
        foreach (flag_paths() as $p) { if (@is_file($p)) { @unlink($p); } }
        echo json_encode(['ok' => true, 'launched' => false]);
        exit;
    }
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'unknown action']);
    exit;
}

$at = launched_at();
echo json_encode(['launched' => $at !== null, 'at' => $at]);
