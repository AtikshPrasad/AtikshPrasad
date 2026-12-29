// Redraws the activity city from GitHub's own contribution data. Runs daily in .github/workflows/city.yml.
import { readFileSync, writeFileSync } from "node:fs";
const login = process.env.LOGIN, res = await fetch("https://api.github.com/graphql", {
  method: "POST", headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
  body: JSON.stringify({ query: "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date weekday contributionCount}}}}}}", variables: { login } }),
});
const cal = (await res.json()).data?.user?.contributionsCollection.contributionCalendar;
if (!cal?.weeks?.length) throw new Error(`No contribution data (HTTP ${res.status})`); // keep yesterday's picture
const S = 19.4, px = (w, d) => 172 + (w - d) * S * 0.9, py = (w, d) => 158 + (w + d) * S * 0.36;
const poly = (pts, fill) => `<path d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z" fill="${fill}"/>`;
const active = cal.weeks.flatMap((w) => w.contributionDays).filter((d) => d.contributionCount).length;
for (const [theme, fg, mu, ac, empty] of [["dark", "#eef0fb", "#a0abc8", "#4a86f0", "#18223c"], ["light", "#1d1d1f", "#5c5c62", "#0f6ad1", "#dfe3ec"]]) {
  let body = "";
  cal.weeks.forEach((week, w) => week.contributionDays.forEach(({ weekday: d, contributionCount: n }) => {
    const g = 0.1, h = n && Math.min(16 + n * 15, 150), at = (a, b, z = h) => [px(w + a, d + b), py(w + a, d + b) - z];
    if (n) body += poly([at(g, 1 - g), at(1 - g, 1 - g), at(1 - g, 1 - g, 0), at(g, 1 - g, 0)], "#1d56c4") + poly([at(1 - g, g), at(1 - g, 1 - g), at(1 - g, 1 - g, 0), at(1 - g, g, 0)], "#123a8a");
    body += poly([at(g, g), at(1 - g, g), at(1 - g, 1 - g), at(g, 1 - g)], n ? (n > 4 ? "#bcd3ff" : "#6fa0ff") : empty);
  }));
  body += `<g text-anchor="end"><text class="h" x="1148" y="150" font-size="124" fill="${fg}">${cal.totalContributions}</text><text x="1148" y="196" font-size="27" fill="${mu}">contributions this past year</text></g><text x="52" y="566" font-size="27" fill="${mu}">${active} active days,</text><text x="52" y="602" font-size="27" fill="${ac}">one tower each.</text>`;
  const file = new URL(`assets/city-${theme}.svg`, import.meta.url), old = readFileSync(file, "utf8");
  writeFileSync(file, old.replace(/<!--city-->[^]*<!--\/city-->/, () => `<!--city-->${body}<!--/city-->`));
}
