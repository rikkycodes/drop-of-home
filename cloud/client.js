import { createClient } from "@supabase/supabase-js";
import { url, key, gateway } from "./settings.js";
import { simulate, planner } from "../dist/demo.js";
const supa = createClient(url, key, {
  auth: { detectSessionInUrl: false, storageKey: "drop-session" },
});
let refresh = () => {};
export function listen(reload) {
  refresh = reload;
  const label = document.querySelector("#sync");
  supa
    .channel("stock-and-requests")
    .on(
      "postgres_changes",
      { schema: "public", table: "doh_refresh", event: "UPDATE" },
      reload,
    )
    .subscribe((s) => {
      label.textContent =
        s === "SUBSCRIBED" ? "● Live updates" : "Periodic refresh";
    });
  supa.auth.onAuthStateChange((event) => {
    if (["SIGNED_OUT", "SIGNED_IN"].includes(event)) setTimeout(refresh, 0);
  });
}
export async function api(path, body) {
  const [route, query] = path.split("?");
  if (
    ["benchmarks", "explain", "scenario", "guide", "guide/clear"].includes(
      route,
    )
  )
    return simulate(path, body);
  if (route === "login" || route === "register") {
    if (route === "register") {
      const res = await fetch(url + "/functions/v1/register-demo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: key,
          Authorization: "Bearer " + gateway,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok)
        throw Error((await res.json()).message || "Registration unavailable.");
    }
    const { error } = await supa.auth.signInWithPassword({
      email: body.username + "@example.com",
      password: body.password,
    });
    if (error)
      throw Error(
        error.status === 429
          ? "Please wait before trying again."
          : route === "register"
            ? "Account created. Please sign in."
            : "Check your username and demo password.",
      );
    simulate("guide/clear", {});
    return;
  }
  if (route === "logout") {
    const { error } = await supa.auth.signOut({ scope: "local" });
    if (error) throw Error("Could not sign out. Please retry.");
    simulate("guide/clear", {});
    return;
  }
  if (route === "state") {
    const params = new URLSearchParams(query);
    const { data, error } = await supa.rpc("doh_network", {
      a: Number(params.get("area")),
      rad: Number(params.get("radius")),
    });
    if (error || !data) throw Error("Cloud unavailable.");
    data.plans = planner(data.stock);
    data.events = data.notices.map((n) => ({
      time: n.created,
      message: n.message,
    }));
    if (data.user?.role === "donor") {
      for (const r of data.requests)
        if (r.km != null)
          r.estimate = simulate("explain", {
            km: r.km,
            accepted: 0,
            missed: 0,
            days: 0,
          });
    }
    return data;
  }
  if(route==="report"){const {error}=await supa.rpc("doh_report",{b:body});if(error) throw Error("Could not send report. Please retry.");return;}
  let [op, id, action] = route.split("/");
  if (id) {
    op = action || op;
    body = { id: Number(id) };
  }
  const { error } = await supa.rpc(
    route === "community" ? "doh_community" : "doh_action",
    route === "community" ? { op: body.op, b: body } : { op, b: body },
  );
  if (error)
    throw Error(
      error.code === "P0001"
        ? error.message
        : "Could not save. Check your session and refresh.",
    );
}
