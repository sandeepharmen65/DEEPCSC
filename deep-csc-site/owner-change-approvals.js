(() => {
  const actionLabels = {
    update: 'wants to edit',
    archive: 'wants to move to Recently deleted',
    restore: 'wants to restore',
    delete: 'requests permanent deletion of'
  };
  const targetLabels = { profile: 'customer profile', application: 'application', document: 'uploaded document' };

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  async function refresh(section) {
    const backend = window.DeepCSCBackend;
    if (!backend || backend.getAssuranceLevel?.() !== 'aal2' || section.dataset.loading === 'true') return;
    section.dataset.loading = 'true';
    const list = section.querySelector('.owner-change-approval-list');
    const count = section.querySelector('.owner-change-approval-count');
    list.replaceChildren(make('p', 'password-note', 'Loading customer change requests…'));
    try {
      const changes = await backend.listOwnerCustomerChanges();
      count.textContent = String(changes.length) + ' awaiting review';
      list.replaceChildren();
      if (!changes.length) list.append(make('p', 'password-note', 'No customer changes are waiting for approval.'));
      for (const change of changes) {
        const card = make('article', 'owner-record-card owner-change-approval-card');
        const target = targetLabels[change.target_type] || 'customer record';
        card.append(make('strong', '', (actionLabels[change.action] || 'wants to change') + ' ' + target));
        card.append(make('p', '', 'Customer account: ' + change.customer_id));
        card.append(make('small', '', 'Requested ' + new Date(change.requested_at).toLocaleString() + ' · Ref ' + String(change.id).slice(0, 8).toUpperCase()));
        const payload = change.payload && typeof change.payload === 'object' ? change.payload : {};
        for (const [key, value] of Object.entries(payload)) {
          const label = key.replaceAll('_', ' ');
          const text = value === null || value === undefined || value === '' ? '(empty)' : String(value);
          card.append(make('p', 'owner-change-approval-value', label + ': ' + text));
        }
        const actions = make('div', 'customer-data-actions');
        const approve = make('button', 'owner-tool-button owner-tool-primary', 'Approve change');
        const reject = make('button', 'auth-switch', 'Reject request');
        const result = make('small', 'password-note', '');
        approve.type = 'button'; reject.type = 'button';
        approve.addEventListener('click', async () => {
          if (!confirm('Approve this request? The customer record will change now.')) return;
          approve.disabled = true; reject.disabled = true; result.textContent = 'Applying approved change…';
          try {
            if (change.action === 'delete') await backend.removeFilesForCustomerChange(change.id);
            await backend.reviewCustomerChangeRequest(change.id, true);
            section.dataset.loading = 'false';
            await refresh(section);
          } catch (error) {
            result.textContent = error.message || 'The request could not be applied.';
            approve.disabled = false; reject.disabled = false;
          }
        });
        reject.addEventListener('click', async () => {
          if (!confirm('Reject this change? The customer data will stay unchanged.')) return;
          approve.disabled = true; reject.disabled = true; result.textContent = 'Recording decision…';
          try {
            await backend.reviewCustomerChangeRequest(change.id, false);
            section.dataset.loading = 'false';
            await refresh(section);
          } catch (error) {
            result.textContent = error.message || 'The decision could not be saved.';
            approve.disabled = false; reject.disabled = false;
          }
        });
        actions.append(approve, reject); card.append(actions, result); list.append(card);
      }
    } catch (error) {
      count.textContent = 'Approval queue unavailable';
      list.replaceChildren(make('p', 'password-note owner-error', error.message || 'Could not load customer change requests.'));
    } finally {
      section.dataset.loading = 'false';
    }
  }

  function attach() {
    const content = document.querySelector('#owner-content');
    const applications = content?.querySelector('#owner-applications');
    if (!content || !applications) return;
    let section = content.querySelector('#owner-change-approvals');
    if (!section) {
      section = make('section', 'owner-dashboard-section owner-change-approvals');
      section.id = 'owner-change-approvals';
      const heading = make('h4', '', 'Customer changes · owner approval');
      const description = make('p', 'password-note', 'Customer edits, archive, restore and deletion requests stay pending until you approve them here. Rejected or pending requests leave the saved record unchanged.');
      const count = make('strong', 'owner-change-approval-count', '');
      count.setAttribute('aria-live', 'polite');
      const list = make('div', 'owner-record-list owner-change-approval-list');
      section.append(heading, description, count, list);
      content.insertBefore(section, applications);
    }
    void refresh(section);
  }

  const observer = new MutationObserver(attach);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('deepcsc:owner-dashboard-ready', attach);
  attach();
})();
