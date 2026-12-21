import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QRCodeSVG } from "qrcode.react";
import "./style.css";
const api = import.meta.env.VITE_API_URL || "http://127.0.0.1:3000";
const profile = new URLSearchParams(location.search).get("profile");
const blank = {
  name: "Sam Noor",
  title: "Product Designer",
  arName: "سام نور",
  arTitle: "مصمم منتجات",
  mobile: "+971 50 000 0000",
  email: "sam@example.com",
  active: true,
  expires: new Date(Date.now() + 31536000000).toISOString(),
};
function Card({ e, org }) {
  const esc = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const vc = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:" + esc(e.name),
    "N:;" + esc(e.name) + ";;;",
    "ORG:" + esc(org),
    "TITLE:" + esc(e.title),
    "TEL;TYPE=CELL:" + esc(e.mobile),
    "EMAIL:" + esc(e.email),
    "END:VCARD",
    "",
  ].join("\r\n");
  return (
    <article>
      <small>{org}</small>
      <h2>{e.name}</h2>
      {e.title}
      <h3 dir="rtl">{e.arName}</h3>
      <div dir="rtl">{e.arTitle}</div>
      <hr />
      {e.mobile}
      <br />
      {e.email}
      {profile ? (
        <p>
          <a
            download="contact.vcf"
            href={"data:text/vcard;charset=utf-8," + encodeURIComponent(vc)}
          >
            Save contact
          </a>
        </p>
      ) : e.id && e.active && Date.parse(e.expires) > Date.now() ? (
        <center>
          <QRCodeSVG
            marginSize={4}
            value={location.origin + "/?profile=" + e.id}
          />
          <br />
          <a href={"/?profile=" + e.id}>Open saved profile</a>
        </center>
      ) : (
        <p>QR unavailable until saved and active</p>
      )}
    </article>
  );
}
function App() {
  const [data, set] = useState({ rows: [] }),
    [e, edit] = useState(blank),
    [token, key] = useState(""),
    [msg, status] = useState(""),
    [busy, lock] = useState(false),
    [result, show] = useState(null);
  async function call(path, body) {
    const r = await fetch(api + path, {
      method: body ? "POST" : "GET",
      headers: profile
        ? {}
        : {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
      body: body && JSON.stringify(body),
    });
    if (!r.ok)
      throw Error(
        profile
          ? "Contact unavailable"
          : r.status === 401
            ? "Enter your admin token and connect."
            : "Request failed (" +
              r.status +
              "). Check configuration and saved state.",
      );
    return r.json();
  }
  async function run(action) {
    lock(true);
    status("");
    show(null);
    try {
      if (profile) {
        set(await call("/profile/" + encodeURIComponent(profile)));
        return;
      }
      let id = e.id;
      if (action === "save") id = (await call("/employees", e)).id;
      else if (action !== "load")
        show(await call("/wallet/" + id + "/" + action, {}));
      const d = await call("/employees");
      set(d);
      edit(d.rows.find((x) => x.id === id) || d.rows[0] || blank);
      status(
        action === "save"
          ? "Profile saved. Publish updates separately."
          : action === "load"
            ? "Connected"
            : "Request completed",
      );
    } catch (err) {
      status(err.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    run("load");
  }, []);
  if (profile)
    return (
      <main>
        {data.name ? (
          <Card e={data} org={data.organization} />
        ) : (
          msg || "Loading…"
        )}
      </main>
    );
  const saved = data.rows.includes(e);
  return (
    <main>
      <small>HUAWEI WALLET / {data.live ? "LIVE" : "PREVIEW"}</small>
      <h1>Employee cards</h1>
      <input
        aria-label="Admin token"
        type="password"
        placeholder="Admin token"
        value={token}
        onChange={(x) => key(x.target.value)}
      />{" "}
      <button disabled={busy} onClick={() => run("load")}>
        Connect
      </button>
      <p role="status">{msg}</p>
      <section>
        <fieldset disabled={busy}>
          <select
            aria-label="Employee"
            value={e.id || ""}
            onChange={(x) => {
              edit(data.rows.find((r) => r.id === x.target.value) || blank);
              show(null);
            }}
          >
            <option value="">New employee</option>
            {data.rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {Object.entries({
            name: "Name",
            title: "Designation",
            arName: "Arabic name",
            arTitle: "Arabic designation",
            mobile: "Mobile",
            email: "Email",
          }).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                dir="auto"
                value={e[k]}
                onChange={(x) => {
                  edit({ ...e, [k]: x.target.value });
                  show(null);
                }}
              />
            </label>
          ))}
          <label>
            Expires at midnight UTC
            <input
              type="date"
              value={e.expires.slice(0, 10)}
              onChange={(x) => edit({ ...e, expires: x.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={e.active}
              onChange={() => edit({ ...e, active: !e.active })}
            />{" "}
            Public contact enabled
          </label>
          <button onClick={() => run("save")}>Save profile</button>
        </fieldset>
        <div>
          <Card e={e} org={data.organization || "Example Group"} />
          <p>Browser approximation · Save changes before issuing.</p>
          {saved && !busy && (
            <>
              <button onClick={() => run("preview")}>Inspect payload</button>
              {data.live && (
                <>
                  <button onClick={() => run("model")}>
                    Create shared model
                  </button>
                  <button onClick={() => run(e.issued ? "update" : "create")}>
                    {e.issued ? "Sync pass" : "Issue pass"}
                  </button>
                </>
              )}
            </>
          )}
          {saved && result?.link && (
            <p>
              <a href={result.link} rel="noreferrer" target="_blank">
                Add to Huawei Wallet ↗
              </a>
            </p>
          )}
        </div>
      </section>
      {saved && result?.preview && (
        <pre>{JSON.stringify(result.preview, null, 2)}</pre>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
