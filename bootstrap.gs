var SRC = 'https://raw.githubusercontent.com/za1913281-dot/alsham/main/backend.gs';
function __src_() {
  var cache = CacheService.getScriptCache();
  var code = cache.get('src');
  if (!code) {
    code = UrlFetchApp.fetch(SRC + '?t=' + Math.floor(Date.now() / 300000)).getContentText();
    cache.put('src', code, 900);
  }
  return code;
}
eval(__src_());
