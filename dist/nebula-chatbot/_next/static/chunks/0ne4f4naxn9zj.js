(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,24146,e=>{"use strict";var a=e.i(18050),s=e.i(71645);e.s(["default",0,function(){let[e,n]=(0,s.useState)(null),[t,c]=(0,s.useState)(!1),[l,i]=(0,s.useState)(null),[r,o]=(0,s.useState)(!1),[d,h]=(0,s.useState)("");(0,s.useEffect)(()=>h(window.location.origin),[]);let u=d?`${d}/v1`:"/v1",p=async()=>{if(!t){c(!0),i(null),o(!1);try{let e=await fetch("/api/keys/generate",{method:"POST"}),a=await e.json();e.ok?n(a.key):i(a.error??"Could not generate a key.")}catch{i("Network error. Try again.")}finally{c(!1)}}},m=async e=>{await navigator.clipboard.writeText(e),o(!0),setTimeout(()=>o(!1),1500)},y=`curl ${u}/chat/completions \\
  -H "Authorization: Bearer ${e??"$NEBULA_API_KEY"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "nebula",
    "messages": [{"role": "user", "content": "hello"}]
  }'`,x=`from openai import OpenAI

client = OpenAI(
    base_url="${u}",
    api_key="${e??"NEBULA_API_KEY"}",
)

resp = client.chat.completions.create(
    model="nebula",              # or nebula-chat / nebula-code / nebula-search
    messages=[{"role": "user", "content": "hello"}],
)
print(resp.choices[0].message.content)`;return(0,a.jsxs)("div",{className:"keys-page",children:[(0,a.jsx)("h1",{className:"keys-title",children:"api keys"}),(0,a.jsx)("p",{className:"keys-sub",children:"one key, any openai-compatible client. smart routing across chat, code, and web search is built in."}),(0,a.jsxs)("div",{className:"card",children:[(0,a.jsx)("h3",{children:"generate a key"}),(0,a.jsx)("p",{className:"muted",children:"keys are shown once — copy it now. they stay valid until the signing secret is rotated."}),(0,a.jsx)("button",{className:"primary-btn",style:{width:"auto",padding:"10px 18px"},onClick:p,disabled:t,children:t?"generating…":e?"generate another":"generate new key"}),l&&(0,a.jsx)("p",{className:"text-[12.5px] mt-4",style:{color:"var(--danger)"},children:l}),e&&(0,a.jsxs)("div",{className:"key-reveal",children:[(0,a.jsx)("code",{children:e}),(0,a.jsx)("button",{className:"copy-btn",onClick:()=>m(e),children:r?"copied":"copy"})]})]}),(0,a.jsxs)("div",{className:"card",children:[(0,a.jsx)("h3",{children:"base url"}),(0,a.jsx)("p",{className:"muted",children:"point any openai sdk at this url."}),(0,a.jsxs)("div",{className:"key-reveal",children:[(0,a.jsx)("code",{children:u}),(0,a.jsx)("button",{className:"copy-btn",onClick:()=>m(u),children:"copy"})]})]}),(0,a.jsxs)("div",{className:"card",children:[(0,a.jsx)("h3",{children:"curl"}),(0,a.jsx)("pre",{className:"code-block",children:y})]}),(0,a.jsxs)("div",{className:"card",children:[(0,a.jsx)("h3",{children:"python (openai sdk)"}),(0,a.jsx)("pre",{className:"code-block",children:x}),(0,a.jsx)("p",{className:"note",children:"models: nebula (auto) · nebula-chat · nebula-code · nebula-search"})]})]})}])}]);