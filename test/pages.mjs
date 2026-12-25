// Made-up pages in the shape of GitHub Enterprise Server 3.20's /pulls. No real people, repositories or titles.
export const SERVER = "https://github.example.com";

export function row({repo = "acme/rocket", number = 1, title = "Add a launch button", author = "mona",
    date = "2026-01-02T03:04:05Z", draft = false, absolute = false} = {}) {
    const path = `/${repo}/pull/${number}`;
    return `
<div id="issue_${number}" class="Box-row Box-row--focus-gray p-0 mt-0 js-navigation-item js-issue-row ">
  <div class="d-flex Box-row--drag-hide position-relative">
    <div class="flex-shrink-0 pt-2 pl-3"><span class="tooltipped tooltipped-e" aria-label="${draft ? "Draft" : "Open"} Pull Request">
      <svg class="octicon octicon-git-pull-request${draft ? "-draft color-fg-muted" : " color-fg-open"}"></svg></span></div>
    <div class="flex-auto min-width-0 p-2 pr-3 pr-md-2">
      <a class="v-align-middle Link--muted h4 pr-1" data-hovercard-type="repository" href="/${repo}">${repo}</a>
      <a id="issue_${number}_link" class="Link--primary v-align-middle no-underline h4 js-navigation-open markdown-title" data-hovercard-type="pull_request" href="${absolute ? SERVER : ""}${path}">${title}</a>
      <batch-deferred-content class="d-inline-block"><div class="commit-build-statuses"><span class="Skeleton d-inline-block"></span></div></batch-deferred-content>
      <div class="d-flex mt-1 text-small color-fg-muted"><span class="opened-by">#${number}
        opened <relative-time datetime="${date}" class="no-wrap">Jan 2, 2026</relative-time> by
        <a class="Link--muted" data-hovercard-type="user" href="/pulls?q=author%3A${author}">${author}</a></span>
        <span class="issue-meta-section ml-2"><svg class="octicon octicon-clock"></svg> updated
          <relative-time datetime="2026-02-02T00:00:00Z" class="no-wrap">Feb 2, 2026</relative-time></span></div>
    </div>
    <a href="${path}" class="Link--muted" aria-label="3 comments"><svg class="octicon octicon-comment"></svg><span>3</span></a>
    <a class="d-block d-md-none position-absolute" aria-label="Link to Issue. ${title}" href="${path}"></a>
  </div>
</div>`;
}

export function page(rows = [], {open = String(rows.length), login = "mona"} = {}) {
    return `<!DOCTYPE html><html><head><meta name="user-login" content="${login}"></head><body>
<deferred-side-panel><div class="blankslate blankslate-spacious"><h3 class="blankslate-heading">Uh oh!</h3></div></deferred-side-panel>
<div class="table-list-header-toggle states flex-auto pl-0">
  <a href="/pulls?q=open" class="btn-link selected"><svg class="octicon octicon-git-pull-request"></svg>
    ${open} Open</a>
  <a href="/pulls?q=closed" class="btn-link "><svg class="octicon octicon-check"></svg>
    12 Closed</a></div>
<div class="js-navigation-container js-active-navigation-container">${rows.join("")}</div></body></html>`;
}
