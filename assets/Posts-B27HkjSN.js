import{r as c,e as d,j as e,P as k,C as m}from"./index-BTz30O4f.js";const S=`# Skill 交给 MCP 服务端分发之后，版本锁定和内容扫描还得自己做

## 发生了什么

2026-11-24，Anthropic 公布了 MCP 的四项扩展：Skills over MCP（公开 beta）、Tasks 和 Elicitation（均已 GA）、File Uploads（即将提供）。我读的是 XenoSpectrum 的转述，没有读规范原文：[Anthropic Expands MCP With Skills, Tasks, Elicitation and File Uploads for Agent Workflows](https://xenospectrum.com/en/mcp-skills-tasks-elicitation-file-uploads-trust-boundary/)。

Skills over MCP 的做法是：服务端声明 \`io.modelcontextprotocol/skills\` 扩展，实现 \`skills/list\` 和 \`skills/get\`，通过 \`resources/read\` 返回 SKILL.md。清单里带每个文件的 URI、字节数和 SHA-256，主机使用前校验字节和 front matter。Skill 按需加载，服务端更新后，用户侧不用重新安装。

同一天，Ox Security 发布了《Plug and Pray》，分析了 2026 年 7 月到 10 月的 542,207 个开源组件。据 [Infosecurity Magazine 的报道](https://www.infosecurity-magazine.com/news/researchers-new-ai-attack-path/)，被标记的 MCP server 里提示注入或工具投毒占 22%，agent skills 里是 26%，而 skills 里安装时执行的占 0%。也就是说，攻击不需要恶意代码，一段写给 Agent 的指令就够了。这些数字我没有在原报告里核对。

## 我们项目里是怎么做的

我们的 Skill 走的是另一条路：集中发布，本地安装。

- Planck 货架负责发布。Skill 和 MCP 发布前，prod 环境会校验安全扫描：没有扫描记录、排队中、失败、状态未知、扫描早于资源最后更新时间、存在严重或高危漏洞，都拒绝发布，只有中危放行。扫描时间早于资源更新时间就算过期，所以内容改过必须重扫。
- 数字员工模板发布时，快照里锁定每个 Skill 的版本号和附属文件的内容寻址 key。Skill 之后再更新，已发布的模板版本不变。
- Kage 在本机按 workspace、.agents、全局、内置四级加载 Skill，用 BM25 按需注入，本地保留 20 个版本，安装时可以做 签名校验。
- 执行时，运行上下文回执会记下每个 Skill 包的哈希，覆盖 SKILL.md 和全部附件，任何文件读不到就标记不可用，不给部分指纹。

## 两种做法的取舍

服务端分发的好处很明确：不用逐台安装，更新立刻生效，Skill 的维护者只改一处。代价有两个。

第一个是版本漂移。服务端改一次，所有会话下次加载就拿到新内容，出了问题没法按版本回滚，也没法复现上周那次运行用的是哪一版。我们的模板锁定版本，换来的是可复现，代价是更新要重新发布。

第二个是信任面扩大。Skill 的内容来自 MCP 服务端，服务端被改，所有用户同时受影响。SHA-256 清单只能证明拿到的字节和清单一致，清单本身也来自同一个服务端，所以哈希不能证明内容是安全的。报道里也把文件完整性和 Skill 自身的安全分开讲。

集中发布加本地安装的代价是更新慢、版本多、要自己做分发。它的好处是在发布这一个点上能做扫描，并且能把"哪一版被哪次运行用了"记下来。

## 我的判断

我认为这类扩展会被广泛采用，因为省掉分发和更新是实打实的收益。但采用时，有三件事要自己补，不能指望协议提供。

1. 版本锁定。至少让运行记录里能查到当次用的是哪个哈希。我们已经在运行上下文回执里记录了 Skill 包的哈希，如果接入服务端分发的 Skill，也会这样记，因为出问题时要能回答"当时用的是哪一版"。
2. 内容扫描。扫描对象要包含指令内容，而不只是脚本。我们的发布门禁调用的是已有的安全扫描，具体覆盖哪些规则我没有逐条核对，所以不能说它已经覆盖了指令类攻击。
3. 变更可见。工具或 Skill 的内容变了，要有人知道。我们对第三方 MCP 服务端实际运行的代码没有核验，也没有工具描述变化的告警，这是现状里的缺口。

最后补一句边界：我们没有实现 Skills over MCP，也没有实现 MCP Tasks 和 Elicitation，上面的对比建立在媒体转述上。真要接入，我会先读规范原文，再决定哪些环节放在服务端、哪些留在发布门禁。
`,u=Object.assign({"../data/posts/2026-11-27.md":S}),i=Object.entries(u).map(([n,t])=>{var a,l,r;const s=((a=/(\d{4}-\d{2}-\d{2})/.exec(n))==null?void 0:a[1])??"",o=((r=(l=/^#\s+(.+)$/m.exec(t))==null?void 0:l[1])==null?void 0:r.trim())??s;return{date:s,title:o,body:t.replace(/^#\s+.+\n?/m,"")}}).sort((n,t)=>t.date.localeCompare(n.date));function h(){var a;const[n,t]=c.useState(((a=i[0])==null?void 0:a.date)??""),s=i.find(l=>l.date===n),o=c.useMemo(()=>s?d(s.body):"",[s]);return e.jsxs(e.Fragment,{children:[e.jsx(k,{eyebrow:"技术观点",title:"AI Agent 动向与我的看法",lead:`共 ${i.length} 篇，每周一篇。`}),i.length===0?e.jsx(m,{kind:"info",children:"还没有文章，每日任务每 7 天起草一篇。"}):e.jsxs("div",{className:"resume-layout",children:[e.jsxs("article",{className:"md",children:[e.jsx("h2",{className:"post-title",children:s==null?void 0:s.title}),e.jsx("p",{className:"muted",children:s==null?void 0:s.date}),e.jsx("div",{dangerouslySetInnerHTML:{__html:o}})]}),e.jsxs("nav",{className:"resume-toc","aria-label":"文章列表",children:[e.jsx("p",{children:"全部文章"}),i.map(l=>e.jsxs("a",{href:"#/posts","aria-current":l.date===n?"true":void 0,onClick:r=>{r.preventDefault(),t(l.date),window.scrollTo({top:0})},children:[e.jsx("span",{className:"muted small",children:l.date}),e.jsx("br",{}),l.title]},l.date))]})]})]})}export{i as POSTS,h as default};
