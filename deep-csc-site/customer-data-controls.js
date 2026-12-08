(() => {
  let rendering = false;
  let renderAgain = false;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function notify(message) {
    const list = document.querySelector('#account-applications');
    if (!list) return;
    const note = make('p', 'customer-data-note', message);
    note.setAttribute('role', 'status');
    list.prepend(note);
  }

  function field(labelText, name, value, type = 'text', maxLength = 5000) {
    const label = make('label', '', labelText);
    const input = type === 'textarea' ? document.createElement('textarea') : document.createElement('input');
    if (type !== 'textarea') input.type = type;
    input.name = name;
    input.maxLength = maxLength;
    input.value = value || '';
    if (name === 'applicantName') input.required = true;
    if (name === 'mobile') {
      input.type = 'tel';
      input.inputMode = 'numeric';
      input.pattern = '[0-9]{10}';
      input.maxLength = 10;
      input.required = true;
    }
    if (name === 'contactEmail') input.type = 'email';
    label.append(input);
    return label;
  }

  function setBusy(button, busy, busyText) {
    if (busy) {
      button.dataset.previousLabel = button.textContent;
      button.disabled = true;
      button.textContent = busyText;
    } else {
      button.disabled = false;
      if (button.dataset.previousLabel) button.textContent = button.dataset.previousLabel;
      delete button.dataset.previousLabel;
    }
  }

  async function refresh() {
    if (rendering) { renderAgain = true; return; }
    const backend = window.DeepCSCBackend;
    const account = backend?.getAccount?.();
    const list = document.querySelector('#account-applications');
    if (!backend || !account?.id || !list || String(account.email || '').toLowerCase() === 'sandeepharmen@gmail.com') return;
    rendering = true;
    try {
      const [applications, changeRequests] = await Promise.all([
        backend.listApplications(), backend.listMyCustomerChangeRequests()
      ]);
      const active = applications.filter(item => !item.deleted_at);
      const archived = applications.filter(item => item.deleted_at);
      const liveList = make('div', 'customer-active-requests');
      const pending = (changeRequests || []).filter(item => item.status === 'pending');
      const pendingSection = make('section', 'customer-change-requests');
      pendingSection.append(make('h3', '', 'Change requests'));
      pendingSection.append(make('p', 'customer-data-note', 'Your saved information stays as it is until Punjab CSC reviews the request.'));
      if (!pending.length) pendingSection.append(make('p', 'customer-data-empty', 'No changes are waiting for review.'));
      for (const change of pending) {
        const label = ({profile:'Profile',application:'Application',document:'Document'})[change.target_type] || 'Record';
        const action = ({update:'edit',archive:'move to Recently deleted',restore:'restore',delete:'permanently delete'})[change.action] || 'change';
        pendingSection.append(make('p', 'customer-change-pending', label + ' change request · ' + action + ' · submitted ' + new Date(change.requested_at).toLocaleString()));
      }
      const reviewed = (changeRequests || []).filter(item => item.status !== 'pending').slice(0, 5);
      for (const change of reviewed) {
        const decision = change.status === 'approved' ? 'Approved' : 'Not approved';
        const label = ({profile:'Profile',application:'Application',document:'Document'})[change.target_type] || 'Record';
        pendingSection.append(make('p', 'customer-change-reviewed', decision + ' · ' + label + ' · ' + new Date(change.reviewed_at || change.requested_at).toLocaleString() + (change.review_note ? ' · ' + change.review_note : '')));
      }
      const title = make('h3', '', 'My requests');
      liveList.append(title);
      if (!active.length) liveList.append(make('p', 'customer-data-empty', 'You have no active requests yet.'));
      for (const application of active) liveList.append(await renderApplication(application, false));

      const recycle = make('section', 'customer-recycle-bin');
      recycle.id = 'customer-recycle-bin';
      recycle.append(make('h3', '', 'Recently deleted'), make('p', '', 'Archived requests stay private in your account. Restore one to use its files again, or permanently remove it.'));
      if (!archived.length) recycle.append(make('p', 'customer-data-empty', 'Nothing is in Recently deleted.'));
      for (const application of archived) recycle.append(await renderApplication(application, true));
      list.replaceChildren(pendingSection, liveList, recycle);
      const count = document.querySelector('#account-app-count');
      if (count) count.textContent = String(active.length);
    } catch (error) {
      list.textContent = error.message || 'Your requests could not be loaded.';
    } finally {
      rendering = false;
      if (renderAgain) { renderAgain = false; refresh(); }
    }
  }

  async function renderApplication(application, archived) {
    const card = make('article', 'customer-application-card');
    const title = make('strong', '', application.service || 'Service request');
    const reference = make('p', '', 'Application number: ' + (application.application_number || 'Pending'));
    const status = make('p', '', (application.status || 'new') + ' · ' + new Date(application.created_at).toLocaleDateString());
    card.append(title, reference, status);
    card.append(make('p', '', 'Applicant: ' + (application.applicant_name || '') + ' · Mobile: ' + (application.mobile || '')));
    if (application.contact_email) card.append(make('p', '', 'Contact email: ' + application.contact_email));
    if (application.notes) card.append(make('p', 'customer-application-notes', application.notes));
    if (application.location_sharing_consented && Number.isFinite(Number(application.location_latitude))) {
      card.append(make('p', 'customer-location-note', 'One-time GPS pin saved for this home visit · approximate accuracy ±' + Math.round(Number(application.location_accuracy_m)) + ' m.'));
    }

    const docs = Array.isArray(application.customer_documents) ? application.customer_documents : [];
    const visibleDocs = archived ? docs : docs.filter(doc => !doc.deleted_at);
    const removedDocs = archived ? [] : docs.filter(doc => doc.deleted_at);
    if (visibleDocs.length) {
      card.append(make('strong', '', archived ? 'Uploaded documents (restore request to open)' : 'Your uploaded documents'));
      for (const doc of visibleDocs) {
        const row = make('div', 'customer-document-row');
        row.append(make('span', '', doc.original_name));
        if (!archived) {
          const actions = make('div', 'customer-data-actions');
          const linkButton = make('button', 'auth-switch', 'Create private link');
          linkButton.type = 'button';
          linkButton.addEventListener('click', async () => {
            setBusy(linkButton, true, 'Preparing…');
            try {
              const signed = await window.DeepCSCBackend.createMyDocumentLink(doc.object_path);
              const link = make('a', 'customer-file-link', 'Open file · valid 60 sec');
              link.href = signed; link.target = '_blank'; link.rel = 'noopener noreferrer';
              linkButton.replaceWith(link);
            } catch (error) { setBusy(linkButton, false); linkButton.textContent = 'Create private link'; notify(error.message); }
          });
          actions.append(linkButton);
          const archiveButton = make('button', 'auth-switch', 'Request file archive');
          archiveButton.type = 'button';
          archiveButton.addEventListener('click', async () => {
            if (!confirm('Move this uploaded file to Recently deleted? You can restore it later.')) return;
            setBusy(archiveButton, true, 'Moving…');
            try { await window.DeepCSCBackend.archiveMyDocument(doc.id, application.id); await refresh(); notify('File archive request sent to Punjab CSC for approval.'); }
            catch (error) { setBusy(archiveButton, false); notify(error.message); }
          });
          actions.append(archiveButton); row.append(actions);
        }
        card.append(row);
      }
    }
    if (removedDocs.length && !archived) {
      const details = document.createElement('details');
      details.className = 'customer-application-edit';
      details.append(make('summary', '', 'Recently deleted files (' + removedDocs.length + ')'));
      for (const doc of removedDocs) {
        const row = make('div', 'customer-document-row');
        row.append(make('span', '', doc.original_name));
        const restore = make('button', 'auth-switch', 'Request file restore'); restore.type = 'button';
        restore.addEventListener('click', async () => {
          setBusy(restore, true, 'Restoring…');
        try { await window.DeepCSCBackend.restoreMyDocument(doc.id, application.id); await refresh(); notify('File restore request sent to Punjab CSC for approval.'); }
          catch (error) { setBusy(restore, false); notify(error.message); }
        });
        row.append(restore); details.append(row);
      }
      card.append(details);
    }

    if (archived) {
      const actions = make('div', 'customer-data-actions');
      const restore = make('button', 'owner-tool-button', 'Request restore');
      restore.type = 'button';
      restore.addEventListener('click', async () => {
        setBusy(restore, true, 'Restoring…');
        try { await window.DeepCSCBackend.restoreMyApplication(application.id); await refresh(); notify('Restore request sent to Punjab CSC for approval.'); }
        catch (error) { setBusy(restore, false); notify(error.message); }
      });
      const remove = make('button', 'auth-switch', 'Delete permanently');
      remove.type = 'button';
      remove.addEventListener('click', async () => {
        if (!confirm('Permanently delete this request and all its uploaded files? This cannot be restored and does not cancel a government portal submission.')) return;
        setBusy(remove, true, 'Deleting…');
        try { await window.DeepCSCBackend.deleteApplication(application.id); await refresh(); notify('Permanent deletion request sent to Punjab CSC for approval.'); }
        catch (error) { setBusy(remove, false); notify(error.message); }
      });
      actions.append(restore, remove); card.append(actions);
      return card;
    }

    const edit = document.createElement('details');
    edit.className = 'customer-application-edit';
    edit.append(make('summary', '', 'Edit my request details'));
    const form = document.createElement('form');
    form.append(
      field('Applicant name', 'applicantName', application.applicant_name, 'text', 120),
      field('Mobile number', 'mobile', application.mobile, 'tel', 10),
      field('Contact email', 'contactEmail', application.contact_email, 'email', 254),
      field('Request notes, address or preferred time', 'notes', application.notes, 'textarea', 5000)
    );
    const save = make('button', 'owner-tool-button', 'Request changes'); save.type = 'submit';
    const note = make('small', '', 'Punjab CSC must approve these details before they change. Service and status remain managed by Punjab CSC.');
    form.append(save, note);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const values = new FormData(form);
      setBusy(save, true, 'Saving…');
      try {
        await window.DeepCSCBackend.updateMyApplication(application.id, {
          applicantName: values.get('applicantName'), mobile: values.get('mobile'),
          contactEmail: values.get('contactEmail'), notes: values.get('notes')
        });
        await refresh(); notify('Your request changes were sent to Punjab CSC for approval.');
      } catch (error) { setBusy(save, false); note.textContent = error.message; }
    });
    edit.append(form); card.append(edit);
    const actions = make('div', 'customer-data-actions');
    const archive = make('button', 'auth-switch', 'Request move to Recently deleted');
    archive.type = 'button';
    archive.addEventListener('click', async () => {
      if (!confirm('Move this request to Recently deleted? You can restore it later. This does not cancel a government portal submission.')) return;
      setBusy(archive, true, 'Moving…');
      try { await window.DeepCSCBackend.archiveMyApplication(application.id); await refresh(); notify('Archive request sent to Punjab CSC for approval.'); }
      catch (error) { setBusy(archive, false); notify(error.message); }
    });
    actions.append(archive); card.append(actions);
    return card;
  }

  document.addEventListener('deepcsc:customer-account-ready', refresh);
})();
