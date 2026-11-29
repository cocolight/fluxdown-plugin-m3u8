/**
 * 站点清单：`targetHosts` 的解析与命中判断。
 *
 * 为什么单独成文件：`targetHosts` 现在被两件事共用 —— resolver 的「处理哪些页面」，
 * 以及凭据 `authCookie` 没写 `@站点` 时的**缺省站点约束**。两处各写一遍 `split(",")`
 * 迟早漂移，而漂移的那一天就是凭据按错误清单放行。收成一个函数，语义只有一份。
 *
 * 写法：逗号分隔（顺带接受中文逗号与空白），主机名大小写不敏感，父域覆盖所有子域
 * （`a.com` 命中 `x.a.com`）。清单本身不区分协议 —— 协议区分是凭据 `@站点` 行才有的语义；
 * 照网址习惯写进来的协议前缀、路径、端口会在解析时剥掉，只留主机名。
 */

/**
 * `targetHosts` 原文 → 小写主机名数组。空文本得空数组。
 *
 * 空数组在两条链路上含义**相反**，由调用方各自决定：
 *   - resolver 的页面闸：不处理任何页面（`entry/resolver.ts` 的 `inScope`）；
 *   - 凭据的缺省站点约束：不额外限制，即任意站点都发（`lib/credential.ts` 的 `sitesFromHosts`）。
 */
export function parseHostList(raw: string | null | undefined): string[] {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return [];
  const out: string[] = [];
  const items = s.split(/[,，\s]+/);
  for (let i = 0; i < items.length; i++) {
    const it = normalizeHostItem(items[i]);
    if (it && out.indexOf(it) < 0) out.push(it);
  }
  return out;
}

/**
 * 一条清单项 → 主机名。用户常照网址习惯填 `https://a.com/watch/1` 或 `a.com:8080`，
 * 而匹配侧拿到的是不带端口的 hostname（`hostInList`）。不归一化的话这些值既不算留空、
 * 也永不命中，表现为「填了没生效」且没有任何报错。
 */
function normalizeHostItem(raw: string): string {
  let it = String(raw || "").trim().toLowerCase();
  it = it.replace(/^[a-z][a-z0-9+.\-]*:\/\//, ""); // 协议前缀
  const cut = it.search(/[/?#]/); // 路径 / 查询 / 锚点之后不属于主机名
  if (cut >= 0) it = it.slice(0, cut);
  // 端口；IPv6 字面量 `[::1]` 的冒号在方括号内，不剥
  if (it.charAt(0) !== "[") {
    const colon = it.indexOf(":");
    if (colon >= 0) it = it.slice(0, colon);
  }
  return it;
}

/**
 * 主机名是否命中清单。清单为空 → `false`（调用方自行决定「空清单」是什么语义：
 * resolver 视为不处理页面，凭据视为不限站点）。
 *
 * 传 hostname（不带端口、不带协议）。
 */
export function hostInList(hosts: string[], hostname: string): boolean {
  const h = String(hostname || "").trim().toLowerCase();
  if (!h) return false;
  for (let i = 0; i < hosts.length; i++) {
    const x = hosts[i];
    if (h === x || h.endsWith("." + x)) return true;
  }
  return false;
}
