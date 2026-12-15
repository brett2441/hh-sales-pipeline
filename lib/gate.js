function page({ title, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
:root{--green:#2f4a2c;--cream:#f7f2e8;--ink:#2a2620;--muted:#6d655a;--line:#e2d9c7;--warn:#b4442a;--card:#fffdf8}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--cream)}
.banner{background:#f2c94c;color:#3b2f00;text-align:center;font-weight:700;padding:8px 12px;font-size:14px;letter-spacing:.2px}
main{flex:1;display:grid;place-items:center;padding:28px 16px}
.card{width:min(420px,100%);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px 20px 20px}
h1{margin:0;font-size:24px;color:var(--green)}
p{margin:10px 0 0;color:var(--muted)}
.err{color:var(--warn);font-weight:700}
form{margin-top:16px;display:grid;gap:8px}
label{font-weight:700;font-size:13px}
input{font:inherit;font-size:16px;padding:10px 12px;border-radius:8px;border:1px solid #c79a6a;background:#fff;width:100%}
button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:10px 14px;background:var(--green);color:#fff;cursor:pointer}
button:hover{background:#3d5a35}
footer{background:var(--green);color:#e8efdf;padding:16px 14px;text-align:center;font-size:13.5px}
</style>
</head>
<body>
<div class="banner">Mock-up with example data</div>
<main>
<div class="card" data-screen="lock">
<h1>HH Sales Pipeline</h1>
${body}
</div>
</main>
<footer>&copy; Live.2.100, Inc.</footer>
</body>
</html>`;
}

export function gateHtml({ error = false, unconfigured = false } = {}) {
  const message = unconfigured
    ? "<p>This preview is locked. The password is not set yet.</p>"
    : "<p>This preview is locked. Enter the password to open the board.</p>";
  const err = error ? '<p class="err">That password does not match.</p>' : "";
  const form = unconfigured
    ? ""
    : `<form method="post" action="/unlock">
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" maxlength="200" required autofocus>
<button type="submit">Continue</button>
</form>`;
  return page({ title: "HH Sales Pipeline (mock-up)", body: message + err + form });
}

export function refusedHtml() {
  return page({
    title: "HH Sales Pipeline (mock-up)",
    body: "<p>That request was refused.</p>",
  });
}

export function limitedHtml() {
  return page({
    title: "HH Sales Pipeline (mock-up)",
    body: "<p>Too many tries. Wait a few minutes and try again.</p>",
  });
}
