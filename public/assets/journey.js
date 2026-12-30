(() => {
  'use strict';
  const root = document.querySelector('#decision-journey');
  if (!root || root.dataset.journeyReady === 'true') return;
  const issues = root.querySelector('[data-journey-issues]');
  const controls = root.querySelector('[data-journey-controls]');
  const back = root.querySelector('[data-journey-back]');
  const reset = root.querySelector('[data-journey-reset]');
  const status = root.querySelector('[data-journey-status]');
  const groups = [...root.querySelectorAll('[data-journey-group]')];
  const results = [...root.querySelectorAll('[data-journey-result]')];
  if (!issues || !controls || !back || !reset || !status || !groups.length || !results.length) return;
  const groupByID = new Map(groups.map(group => [group.dataset.journeyGroup, group]));
  const resultByID = new Map(results.map(result => [result.dataset.journeyResult, result]));
  const groupForResult = new Map(results.map(result => [result.dataset.journeyResult, result.closest('[data-journey-group]').dataset.journeyGroup]));
  let issueID = null;
  let resultID = null;

  function render({ focus = false } = {}) {
    issues.hidden = Boolean(issueID);
    controls.hidden = !issueID;
    groups.forEach(group => {
      group.hidden = group.dataset.journeyGroup !== issueID;
      group.querySelector('[data-journey-options]').hidden = Boolean(resultID);
    });
    results.forEach(result => { result.hidden = result.dataset.journeyResult !== resultID; });
    back.textContent = resultID ? 'Change situation' : 'Change topic';
    root.dataset.journeyStage = resultID ? 'result' : issueID ? 'situation' : 'issue';
    root.querySelectorAll('[data-journey-issue]').forEach(link => {
      if (link.dataset.journeyIssue === issueID) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    root.querySelectorAll('[data-journey-situation]').forEach(link => {
      if (link.dataset.journeySituation === resultID) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    status.textContent = resultID ? 'Your starting point is ready below.' : issueID ? 'Choose the situation closest to yours.' : '';
    if (focus) {
      const headingID = resultID ? 'journey-title-' + resultID : issueID ? 'journey-question-' + issueID : 'journey-question';
      root.querySelector('#' + headingID)?.focus();
    }
  }

  function setState(nextIssue, nextResult, { focus = true, updateURL = true } = {}) {
    issueID = nextIssue;
    resultID = nextResult;
    if (updateURL) {
      const url = new URL(location.href);
      url.hash = resultID ? 'journey-answer-' + resultID : issueID ? 'journey-issue-' + issueID : '';
      // Replace one page state rather than adding a history entry for every choice.
      history.replaceState(null, '', url);
    }
    render({ focus });
  }

  function readHash({ focus = false } = {}) {
    const hash = location.hash.slice(1);
    const selectedResult = hash.startsWith('journey-answer-') ? hash.slice('journey-answer-'.length) : '';
    const selectedIssue = hash.startsWith('journey-issue-') ? hash.slice('journey-issue-'.length) : '';
    if (resultByID.has(selectedResult)) setState(groupForResult.get(selectedResult), selectedResult, { focus, updateURL: false });
    else if (groupByID.has(selectedIssue)) setState(selectedIssue, null, { focus, updateURL: false });
    else setState(null, null, { focus, updateURL: false });
  }

  root.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const issueLink = event.target.closest('[data-journey-issue]');
    if (issueLink && root.contains(issueLink) && groupByID.has(issueLink.dataset.journeyIssue)) {
      event.preventDefault();
      setState(issueLink.dataset.journeyIssue, null);
      return;
    }
    const situationLink = event.target.closest('[data-journey-situation]');
    if (situationLink && root.contains(situationLink) && resultByID.has(situationLink.dataset.journeySituation)) {
      event.preventDefault();
      const selected = situationLink.dataset.journeySituation;
      setState(groupForResult.get(selected), selected);
    }
  });
  back.addEventListener('click', () => setState(resultID ? issueID : null, null));
  reset.addEventListener('click', () => setState(null, null));
  window.addEventListener('hashchange', () => readHash({ focus: true }));
  root.dataset.journeyReady = 'true';
  readHash();
})();
