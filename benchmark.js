const uas = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
  "Mozilla/5.0 (X11; Linux x86_64)",
  "Mozilla/5.0 (Linux; Android 10; SM-G975F)",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X)",
  "Unknown device string that does not match anything",
  undefined
];

function oldWay(ua) {
  return ua
    ? ua.includes('Windows')
      ? 'Windows'
      : ua.includes('Mac')
      ? 'macOS'
      : ua.includes('Linux')
      ? 'Linux'
      : ua.includes('Android')
      ? 'Android'
      : ua.includes('iPhone')
      ? 'iPhone'
      : 'Unknown Device'
    : 'Unknown Device';
}

function parseUserAgent(ua) {
  if (!ua) return 'Unknown Device';
  if (ua.includes('Windows')) return 'Windows';
  if (ua.includes('Mac')) return 'macOS';
  if (ua.includes('Linux')) return 'Linux';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iPhone')) return 'iPhone';
  return 'Unknown Device';
}

const regex = /(Windows|Mac|Linux|Android|iPhone)/;
function regexWay(ua) {
  if (!ua) return 'Unknown Device';
  const match = regex.exec(ua);
  if (match) {
    return match[0] === 'Mac' ? 'macOS' : match[0];
  }
  return 'Unknown Device';
}

console.time('oldWay');
for (let i = 0; i < 1000000; i++) {
  oldWay(uas[i % uas.length]);
}
console.timeEnd('oldWay');

console.time('parseUserAgent');
for (let i = 0; i < 1000000; i++) {
  parseUserAgent(uas[i % uas.length]);
}
console.timeEnd('parseUserAgent');

console.time('regexWay');
for (let i = 0; i < 1000000; i++) {
  regexWay(uas[i % uas.length]);
}
console.timeEnd('regexWay');
