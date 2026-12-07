/* A class's or club's own page (practice.js, #/classes): its shared materials (the 자료 tab) and its people (the 구성원
   tab). The data and the server are the Workshop storage's (community/src/workshop-class-storage.js and
   workshop-groups.js); the materials are private to signed-in members of the group, the files stay in each member's
   own storage (보관함) and are shared from there into the group.
   - part 'files':  the group's shares (assignments and materials, newest first), each opened to download its files
                    (an assignment's worksheet JSON shown without its answers), and "내 보관함에서 공유": a file or a
                    folder of one's own storage into this group (assignments by the owner only).
   - part 'people': the group (settings, storage used), members with picture, nickname, role and dates; for the owner
                    roles, the invite permission and removal; the invite codes for the owner and the members granted
                    it; join requests for managers; transfer and delete, or leave.
   Invite links are #/classes?invite=XXXX-XXXX (the old #/workshop/storage?code= links are sent there). */
(() => {
  const path = '/workshop/storage/shared', G = '/workshop/storage/groups';
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  /* what the member typed, as XXXX-XXXX while typing (or the six letters of a class code) */
  function formatCode(v) {
    const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    return s.length > 4 ? s.slice(0, 4) + '-' + s.slice(4) : s;
  }
  const codeOk = v => { const s = String(v || '').toUpperCase().replace(/[\s-]/g, ''); return (s.length === 8 && [...s].every(ch => ALPHABET.includes(ch))) || /^[A-Z0-9]{6}$/.test(s); };
  /* an address's group and invite code: ?group=<id> (or ?class=), ?code= / ?invite= */
  function route(hash) {
    const params = new URLSearchParams(String(hash || '').split('?')[1] || '');
    const raw = params.get('group') || params.get('class') || '';
    const group = /^\d{1,12}$/.test(raw) ? Number(raw) : null;
    const code = params.get('code') || params.get('invite') || '';
    return {group, code: codeOk(code) ? formatCode(code) : ''};
  }
  const AV = /^[A-Za-z0-9_-]{8,32}$/;
  function letterAvatar(name, cls, esc) {
    const n = String(name || '?'); let h = 0; for (const ch of n) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return `<span class="cmav ${cls}" aria-hidden="true" style="background:hsl(${h % 360} 55% 46%)">${esc(([...n][0] || '?').toUpperCase())}</span>`;
  }
  const CSS = `.wsg{display:grid;gap:14px;margin:0 0 18px}.wsg [hidden]{display:none!important}
.wsg label{display:grid;gap:4px;font-size:13px;min-width:0}
.wsg :is(input,select,textarea),.wsg-dialog :is(input,select,textarea){width:100%;box-sizing:border-box;font:inherit;color:inherit;padding:7px 9px;border:1px solid var(--line,#d5dbe6);border-radius:8px;background:var(--surface,#fff)}
.wsg-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.wsg-sp{flex:1}
.wsg-role{font-size:11px;font-weight:600;padding:1px 7px;border-radius:99px;background:var(--accent-soft,#eceaf4);color:var(--accent,#4a3575);white-space:nowrap}
.wsg-role.owner{background:var(--accent,#5c438f);color:var(--paper,#fff)}
.wsg-count{font-size:13px;color:var(--muted,#5c6b7a)}
.wsg-av{width:36px;height:36px;border-radius:50%;flex:none;display:inline-grid;place-items:center;color:#fff;font:600 14px var(--sans,inherit);object-fit:cover}
.wsg-av.sm{width:24px;height:24px;font-size:11px}
.wsg .wsg-panel.wsg-panel{background:var(--surface,#fff);border:1px solid var(--line,#d5dbe6);border-radius:12px;padding:14px 16px;display:grid;gap:10px}
.wsg-panel h3,.wsg-panel h4{margin:0}.wsg-panel h4{font-size:14px}
.wsg-panel p{margin:0}
.wsg-meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--muted,#5c6b7a)}
.wsg-bar{height:6px;border-radius:9px;background:var(--surface-alt,#e8ebf1);overflow:hidden}.wsg-bar span{display:block;height:100%;background:var(--accent,#7059a4)}
.wsg-list{list-style:none;margin:0;padding:0;display:grid}
.wsg-list li{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line,#e3e7ee);flex-wrap:wrap}
.wsg-list li:first-child{border-top:0}
.wsg-who{display:grid;min-width:0;flex:1 1 140px}.wsg-who b{overflow-wrap:anywhere}.wsg-who small{color:var(--muted,#5c6b7a);font-size:12px}
.wsg-acts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.wsg-acts select{width:auto}
.wsg .wsg-perm{display:flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap}.wsg .wsg-perm input{width:auto}
.wsg-code{font:600 26px var(--mono,monospace);letter-spacing:.14em;text-align:center;padding:10px;border:1px dashed var(--accent,#7059a4);border-radius:10px;background:var(--accent-soft,#f6f3fc);color:var(--ink,#3d2c63)}
.wsg-danger{border-color:#e7b4b4}
.wsg-danger .ws-btn.bad{color:var(--bad,#a01818);border-color:#e0a5a5}
.wsg-check{display:flex!important;align-items:center;gap:8px;grid-template-columns:none}
.wsg-check input{width:auto}
.ws-btn{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line,#d5dbe6);background:var(--surface,#fff);border-radius:9px;padding:6px 12px}
.ws-btn.pri{background:var(--accent,#5c438f);border-color:var(--accent,#5c438f);color:#fff;font-weight:650}:root[data-theme=dark] .ws-btn.pri{color:#15121c}
.ws-btn.ghost{background:none}
.wsg-dialog,.ws-share-dialog{width:min(440px,calc(100% - 24px));border:1px solid var(--line,#d5dbe6);border-radius:14px;color:var(--ink);background:var(--paper,#fff);padding:20px}
.wsg-dialog::backdrop,.ws-share-dialog::backdrop{background:#17203675}.wsg-dialog form,.ws-share-dialog form{display:grid;gap:12px}.wsg-dialog h2,.wsg-dialog p,.ws-share-dialog h2{margin:0}.wsg-dialog label,.ws-share-dialog label{display:grid;gap:4px;font-size:13px}
.ws-share-dialog [hidden]{display:none!important}.ws-student-paper{width:min(760px,calc(100% - 24px))}.ws-student-paper li{margin:8px 0}.ws-student-paper p{white-space:pre-wrap}.ws-student-paper img{max-width:100%;height:auto;display:block}
.ws-share-dialog :is(input,select,textarea){width:100%;box-sizing:border-box;font:inherit;color:inherit;padding:7px 9px;border:1px solid var(--line,#d5dbe6);border-radius:8px;background:var(--surface,#fff)}
.ws-share-item{border:1px solid var(--line,#d5dbe6);background:var(--surface,#fff);padding:10px 14px;border-radius:10px;margin:0}.ws-share-item summary{cursor:pointer}.ws-share-item small{margin-inline-start:8px;color:var(--muted)}
.ws-share-instructions{white-space:pre-wrap;overflow-wrap:anywhere}.ws-share-item ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.wsg-note{font-size:13px;color:var(--muted,#5c6b7a)}
@media(max-width:520px){.wsg-list li .wsg-acts{margin-inline-start:46px}.wsg .wsg-panel.wsg-panel{padding:12px}.wsg-code{font-size:22px}}`;

  /* host: where it draws; root: where dialogs go; api(method, path, body): JSON under /api; fetchFile(method, path): a
     file under /api/workshop/storage; group: the class's id; part: 'files' or 'people'; onGone(note): the member left or
     the group closed; invitePage: the address an invite link opens */
  window.HL_WS_CLASS_STORAGE = function mount({host, root, api, fetchFile, text, esc, error, here, av, group, part = 'files', onGone = () => {}, invitePage = ''}) {
    const tr = text;
    if (!document.getElementById('wsg-css')) { const s = document.createElement('style'); s.id = 'wsg-css'; s.textContent = CSS; document.head.append(s); }
    const face = (name, key, cls = 'wsg-av') => (typeof av === 'function' ? av(name, cls, key && AV.test(key) ? key : null) : letterAvatar(name, cls, esc));
    const locale = tr('ko-KR', 'en-US');
    const date = t => (t ? new Date(t * 1000).toLocaleDateString(locale) : '');
    const bytes = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : (n || 0) + ' B');
    const roleName = r => ({owner: tr('소유자', 'Owner'), admin: tr('관리자', 'Admin'), member: tr('멤버', 'Member')}[r] || r);
    const message = e => ({
      group_not_found: tr('그룹을 찾을 수 없거나 더 이상 멤버가 아닙니다.', 'The group was not found or you are no longer a member.'),
      rate_limited: tr('잠시 뒤에 다시 시도해 주세요.', 'Try again in a moment.'),
      class_full: tr('그룹의 정원이 찼습니다.', 'This group is full.'),
      invite_limit: tr('사용 중인 초대 코드가 너무 많습니다. 쓰지 않는 코드를 취소해 주세요.', 'Too many active codes. Revoke one first.'),
      invite_not_found: tr('초대 코드를 찾을 수 없습니다.', 'The invite code was not found.'),
      owner_must_transfer: tr('소유자는 먼저 다른 멤버에게 소유권을 넘겨야 나갈 수 있습니다.', 'Transfer ownership before leaving.'),
      confirm_name: tr('그룹 이름을 정확히 입력해 주세요.', 'Type the group name exactly.'),
      member_not_found: tr('멤버를 찾을 수 없습니다.', 'Member not found.'),
      request_not_found: tr('요청을 찾을 수 없습니다.', 'Request not found.'),
      bad_name: tr('그룹 이름을 입력해 주세요.', 'Enter a group name.'),
      bad_description: tr('소개는 300자까지 쓸 수 있습니다.', 'The description can be up to 300 characters.'),
      bad_share: tr('제목과 파일, 마감 시간을 확인해 주세요.', 'Check the title, file and due date.'),
      forbidden: tr('권한이 없습니다.', 'You do not have permission.'),
      not_found: tr('자료를 찾을 수 없습니다.', 'The material could not be found.'),
      share_too_many_files: tr('한 번에 파일 200개까지 공유할 수 있습니다.', 'Share up to 200 files at a time.'),
      bad_worksheet: tr('과제용 JSON은 문제 제작에서 저장한 문제나 시험지를 사용해 주세요.', 'Use a problem or paper from the problem maker for JSON assignments.'),
      share_limit: tr('공유한 자료가 너무 많습니다. 기존 공유를 정리해 주세요.', 'Remove an old share before adding another.')
    }[e?.code] || error(e?.code));
    const alive = () => here() && host.isConnected;
    const box = document.createElement('div');
    box.className = 'wsg';
    host.replaceChildren(box);
    if (part === 'people') paintDetail(); else paintFiles();

    /* ── 자료: the group's shares, and sharing from one's own storage ── */
    const label = kind => kind === 'assignment' ? tr('과제', 'Assignment') : tr('공유 자료', 'Material');
    async function saveFile(share, file, name, worksheet) {
      const response = await fetchFile('GET', '/shared/' + share + '/files/' + file);
      if (worksheet) {
        const data = await response.json();
        if (data.format !== 'haslalab-assignment') throw {code: 'bad_worksheet'};
        const dialog = document.createElement('dialog');
        dialog.className = 'ws-share-dialog ws-student-paper';
        const title = document.createElement('h2'), list = document.createElement('ol'), close = document.createElement('button');
        title.textContent = data.title || name;
        close.type = 'button'; close.className = 'ws-btn'; close.textContent = tr('닫기', 'Close');
        close.onclick = () => dialog.close(); dialog.onclose = () => dialog.remove();
        for (const question of data.items) {
          const row = document.createElement('li'), qt = document.createElement('p');
          qt.textContent = question.text;
          row.append(qt);
          if (question.figure && /^data:image\/svg\+xml;base64,/.test(question.figure)) {
            const figure = new Image(); figure.src = question.figure; figure.alt = tr('문제 그림', 'Problem figure'); row.append(figure);
          }
          if (question.choices.length) {
            const options = document.createElement('ol'); options.type = 'A';
            for (const choice of question.choices) { const li = document.createElement('li'); li.textContent = choice; options.append(li); }
            row.append(options);
          }
          list.append(row);
        }
        dialog.append(title, list, close); root.append(dialog);
        window.renderMathInElement?.(list, {delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}], throwOnError: false});
        dialog.showModal();
        return;
      }
      const b = await response.blob();
      const url = URL.createObjectURL(b), a = document.createElement('a');
      a.href = url; a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    let role = null;
    async function paintFiles(note = '') {
      if (!alive()) return;
      box.innerHTML = `<div class="wsg-row"><h3 class="wsg-sp">${tr('학급·동아리 자료', 'Class and club materials')}</h3><button type="button" class="ws-btn pri" data-share-new>+ ${tr('내 보관함에서 공유', 'Share from my storage')}</button></div>
        <p class="wsg-note">${tr('구성원만 볼 수 있습니다. 파일은 각자의 보관함에 남고, 여기에는 공유한 자료와 과제가 모입니다.', 'Only members see these. Files stay in each member\'s storage; what they share with the group gathers here.')}</p>
        <p class="ws-note" role="status" data-shared-status>${esc(note)}</p><div class="wsg" data-shared-list><p class="wsg-note">${tr('불러오는 중…', 'Loading…')}</p></div>`;
      const status = box.querySelector('[data-shared-status]');
      box.querySelector('[data-share-new]').onclick = () => shareDialog(status);
      let shares;
      try { ({shares} = await api('GET', path + '?class_id=' + group)); }
      catch (e) { if (alive()) box.querySelector('[data-shared-list]').textContent = message(e); return; }
      if (!alive()) return;
      const area = box.querySelector('[data-shared-list]');
      area.innerHTML = shares.length ? shares.map(s => `<details class="ws-share-item" data-share="${esc(s.id)}" data-share-kind="${esc(s.kind)}"><summary>${esc(s.title)} <small>${label(s.kind)} · ${s.owner ? esc(s.owner) + ' · ' : ''}${tr(`파일 ${s.file_count}개`, `${s.file_count} file${s.file_count === 1 ? '' : 's'}`)} · ${date(s.created_at)}</small></summary>
          ${s.instructions ? `<p class="ws-share-instructions">${esc(s.instructions)}</p>` : ''}
          ${s.due_at ? `<p>${tr('마감', 'Due')} <time datetime="${new Date(s.due_at * 1000).toISOString()}">${new Date(s.due_at * 1000).toLocaleString(locale)}</time></p>` : ''}
          <ul></ul><p role="status"></p>${s.mine ? `<button type="button" class="ws-btn" data-revoke>${tr('공유 취소', 'Stop sharing')}</button>` : ''}</details>`).join('')
        : `<p class="wsg-note">${tr('아직 공유한 자료나 과제가 없습니다.', 'No materials or assignments have been shared yet.')}</p>`;
      area.querySelectorAll('[data-share]').forEach(item => {
        const id = item.dataset.share, st = item.querySelector('[role=status]');
        item.ontoggle = async () => {
          if (!item.open) return;
          try {
            const {files} = await api('GET', path + '/' + id);
            item.querySelector('ul').replaceChildren(...files.map(f => {
              const li = document.createElement('li'), b = document.createElement('button');
              b.type = 'button'; b.className = 'ws-btn'; b.textContent = f.name;
              const worksheet = item.dataset.shareKind === 'assignment' && f.mime === 'application/json';
              b.onclick = async () => { try { await saveFile(id, f.id, f.name, worksheet); } catch (e) { st.textContent = message(e); } };
              li.append(b);
              return li;
            }));
            st.textContent = files.length ? '' : tr('공유할 수 있는 파일이 없습니다.', 'No shared files are available.');
          } catch (e) { st.textContent = message(e); }
        };
        const revoke = item.querySelector('[data-revoke]');
        if (revoke) revoke.onclick = async () => {
          try { await api('DELETE', path + '/' + id); paintFiles(tr('공유를 취소했습니다.', 'Sharing stopped.')); }
          catch (e) { st.textContent = message(e); }
        };
      });
    }
    /* a file or a folder of one's own storage into this group */
    async function shareDialog(status) {
      let store;
      try {
        [store] = await Promise.all([api('GET', '/workshop/storage'), role ? null : api('GET', G + '/' + group).then(d => { role = d.group.role; })]);
      } catch (e) { status.textContent = message(e); return; }
      if (!alive()) return;
      const files = store.files || [], folders = store.folders || [];
      if (!files.length && !folders.length) {
        status.innerHTML = `${esc(tr('보관함에 아직 파일이 없습니다.', 'Your storage has no files yet.'))} <a href="/#/workshop/storage" target="_top">${esc(tr('보관함에 올리기', 'Upload to Storage'))}</a>`;
        return;
      }
      const dialog = document.createElement('dialog');
      dialog.className = 'ws-share-dialog';
      dialog.innerHTML = `<form><h2>${tr('내 보관함에서 공유', 'Share from my storage')}</h2>
        <label>${tr('파일 또는 폴더', 'File or folder')}<select name="pick">${folders.map(f => `<option value="d:${esc(f)}">📁 ${esc(f)}</option>`).join('')}${files.map(f => `<option value="f:${esc(f.id)}">${esc((f.folder ? f.folder + '/' : '') + f.name)}</option>`).join('')}</select></label>
        <label>${tr('종류', 'Type')}<select name="kind"><option value="resource">${label('resource')}</option>${role === 'owner' ? `<option value="assignment">${label('assignment')}</option>` : ''}</select></label>
        <label>${tr('제목', 'Title')}<input name="title" required maxlength="100"></label>
        <label>${tr('안내', 'Instructions')}<textarea name="instructions" rows="3" maxlength="2000"></textarea></label>
        <label data-due hidden>${tr('마감 시간', 'Due date')}<input type="datetime-local" name="due"></label>
        <p class="wsg-note" data-what></p>
        <p role="alert"></p><div class="wsg-acts"><button class="ws-btn pri" type="submit">${tr('공유', 'Share')}</button><button class="ws-btn" type="button" data-close>${tr('닫기', 'Close')}</button></div></form>`;
      const form = dialog.querySelector('form'), fields = form.elements;
      const picked = () => { const v = fields.pick.value; return v.startsWith('f:') ? {file: files.find(f => f.id === v.slice(2))} : {folder: v.slice(2)}; };
      const update = () => {
        const p = picked();
        dialog.querySelector('[data-due]').hidden = fields.kind.value !== 'assignment';
        dialog.querySelector('[data-what]').textContent = p.folder ? tr('현재 폴더에 있는 파일이 공유됩니다. 공유한 파일을 수정하면 새 내용이 보입니다.', 'This shares the files currently in the folder. Members see later revisions to those files.')
          : tr('그룹 구성원이 파일을 내려받을 수 있습니다.', 'Group members can download the file.');
        if (!fields.title.dataset.typed) fields.title.value = (p.file?.name || p.folder.split('/').pop() || '').slice(0, 100);
      };
      fields.title.oninput = () => { fields.title.dataset.typed = '1'; };
      fields.pick.onchange = fields.kind.onchange = update;
      update();
      dialog.onclose = () => dialog.remove();
      dialog.querySelector('[data-close]').onclick = () => dialog.close();
      form.onsubmit = async e => {
        e.preventDefault();
        const submit = form.querySelector('[type=submit]'), p = picked(), kind = fields.kind.value;
        submit.disabled = true;
        try {
          await api('POST', path, {class_id: group, kind, title: fields.title.value, instructions: fields.instructions.value,
            ...(kind === 'assignment' && fields.due.value ? {due_at: Math.floor(new Date(fields.due.value).getTime() / 1000)} : {}),
            ...(p.file ? {file_id: p.file.id} : {folder: p.folder})});
          dialog.close();
          paintFiles(tr('공유했습니다.', 'Shared.'));
        } catch (error) { form.querySelector('[role=alert]').textContent = message(error); }
        finally { submit.disabled = false; }
      };
      root.append(dialog);
      dialog.showModal?.();
    }

    /* ── 구성원: the group, its members and its ways in ── */
    async function paintDetail(note = '') {
      if (!alive()) return;
      box.innerHTML = `<p class="wsg-note">${tr('불러오는 중…', 'Loading…')}</p>`;
      let d;
      try { d = await api('GET', G + '/' + group); }
      catch (e) { if (alive()) box.innerHTML = `<p class="ws-note" role="alert">${esc(message(e))}</p>`; return; }
      if (!alive()) return;
      const g = d.group, owner = g.role === 'owner', manager = g.role !== 'member', inviter = owner || !!g.can_invite;
      role = g.role;
      const pct = g.storage.quota ? Math.min(100, Math.round(g.storage.used / g.storage.quota * 1000) / 10) : 0;
      const expiry = i => (i.expires_at ? tr(`${date(i.expires_at)}까지`, `until ${date(i.expires_at)}`) : tr('만료 없음', 'No expiry'));
      const uses = i => (i.max_uses == null ? tr(`${i.uses}회 사용 · 제한 없음`, `${i.uses} used · unlimited`) : tr(`${i.uses}/${i.max_uses}회 사용`, `${i.uses}/${i.max_uses} used`));
      const memberRow = m => {
        const acts = [];
        if (owner && m.role !== 'owner') {
          acts.push(`<select data-wsg-role="${esc(m.nickname)}" aria-label="${tr(`${esc(m.nickname)} 역할`, `Role of ${esc(m.nickname)}`)}"><option value="member"${m.role === 'member' ? ' selected' : ''}>${roleName('member')}</option><option value="admin"${m.role === 'admin' ? ' selected' : ''}>${roleName('admin')}</option></select>`);
          acts.push(`<label class="wsg-perm"><input type="checkbox" data-wsg-perm="${esc(m.nickname)}"${m.can_invite ? ' checked' : ''}> ${tr('초대 권한', 'Can invite')}</label>`);
        }
        if (!m.me && m.role !== 'owner' && (owner || (manager && m.role === 'member'))) acts.push(`<button type="button" class="ws-btn" data-wsg-remove="${esc(m.nickname)}">${tr('내보내기', 'Remove')}</button>`);
        return `<li data-member="${esc(m.nickname)}">${face(m.nickname, m.avatar)}<span class="wsg-who"><b>${esc(m.nickname)}${m.me ? ` <small>(${tr('나', 'you')})</small>` : ''}</b>
          <small>${tr('참여', 'Joined')} ${date(m.joined_at)}${m.last_active_at ? ` · ${tr('최근 활동', 'Active')} ${date(m.last_active_at)}` : ''}${!owner && manager && m.can_invite && m.role !== 'owner' ? ` · ${tr('초대 권한', 'Can invite')}` : ''}</small></span>
          ${owner && m.role !== 'owner' ? '' : `<span class="wsg-role ${esc(m.role)}">${roleName(m.role)}</span>`}<span class="wsg-acts">${acts.join('')}</span></li>`;
      };
      const others = d.members.filter(m => m.role !== 'owner');
      box.innerHTML = `<section class="wsg-panel" aria-labelledby="wsg-h"><div class="wsg-row"><h3 id="wsg-h">${esc(g.name)}</h3><span class="wsg-role ${esc(g.role)}">${roleName(g.role)}</span>${g.approval ? `<span class="wsg-count">🔒 ${tr('참여 승인 필요', 'Approval required')}</span>` : ''}</div>
          ${g.description ? `<p>${esc(g.description)}</p>` : ''}
          <p class="wsg-meta"><span class="wsg-row">${face(g.owner.nickname, g.owner.avatar, 'wsg-av sm')} ${tr('소유자', 'Owner')} ${esc(g.owner.nickname)}</span><span>${tr('만든 날', 'Created')} ${date(g.created_at)}</span><span>${tr(`멤버 ${g.member_count}/${g.seats}명`, `${g.member_count}/${g.seats} members`)}</span></p>
          <div><div class="wsg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${tr('공유 자료 용량', 'Shared storage')}"><span style="width:${pct}%"></span></div>
          <p class="wsg-note">${tr(`공유 자료 ${bytes(g.storage.used)} / ${bytes(g.storage.quota)} · 파일 ${g.storage.files}개 · 공유 ${g.storage.shares}건`, `Shared ${bytes(g.storage.used)} / ${bytes(g.storage.quota)} · ${g.storage.files} files · ${g.storage.shares} shares`)}</p></div>
        </section>
        <p class="ws-note" role="status" data-wsg-status>${esc(note)}</p>
        ${inviter ? `<section class="wsg-panel" aria-labelledby="wsg-inv-h"><div class="wsg-row"><h4 id="wsg-inv-h">${tr('초대 코드', 'Invite codes')}</h4><span class="wsg-sp"></span><button type="button" class="ws-btn pri" data-wsg-invite>${tr('초대 코드 만들기', 'New invite code')}</button></div>
          ${(d.invites || []).length ? `<ul class="wsg-list">${d.invites.map(i => `<li><span class="wsg-who"><b>${tr(`<span class="mono">${esc(i.hint.slice(0, 2))}</span>로 시작하는 코드`, `Code starting <span class="mono">${esc(i.hint.slice(0, 2))}</span>`)}</b><small>${expiry(i)} · ${uses(i)}${i.created_by ? ' · ' + esc(i.created_by) : ''}</small></span>
            <span class="wsg-acts"><button type="button" class="ws-btn" data-wsg-regen="${esc(i.id)}">${tr('새로 만들기', 'Regenerate')}</button><button type="button" class="ws-btn" data-wsg-revoke="${esc(i.id)}">${tr('취소', 'Revoke')}</button></span></li>`).join('')}</ul>`
            : `<p class="wsg-note">${tr('사용 중인 초대 코드가 없습니다.', 'No active invite codes.')}</p>`}
          <p class="wsg-note">${tr('코드는 만들 때 한 번만 보입니다. 잊었다면 "새로 만들기"로 바꾸세요.', 'A code is shown once, when it is made. Regenerate it if it is lost.')}${g.class_code ? ` ${tr('기존 학급 코드', 'Class code')} <b class="mono">${esc(g.class_code)}</b>${tr('도 쓸 수 있습니다.', ' also works.')}` : ''}</p></section>` : ''}
        ${manager && d.requests?.length ? `<section class="wsg-panel" aria-labelledby="wsg-req-h"><h4 id="wsg-req-h">${tr(`참여 요청 ${d.requests.length}`, `Join requests (${d.requests.length})`)}</h4><ul class="wsg-list">${d.requests.map(r => `<li>${face(r.nickname, r.avatar)}<span class="wsg-who"><b>${esc(r.nickname)}</b><small>${tr('요청', 'Asked')} ${date(r.requested_at)}</small></span>
          <span class="wsg-acts"><button type="button" class="ws-btn pri" data-wsg-approve="${esc(r.nickname)}">${tr('승인', 'Approve')}</button><button type="button" class="ws-btn" data-wsg-deny="${esc(r.nickname)}">${tr('거절', 'Decline')}</button></span></li>`).join('')}</ul></section>` : ''}
        <section class="wsg-panel" aria-labelledby="wsg-mem-h"><h4 id="wsg-mem-h">${tr(`멤버 ${d.members.length}명`, `Members (${d.members.length})`)}</h4>
          ${owner ? `<p class="wsg-note">${tr('초대 권한을 준 멤버만 학급 코드·참여 링크·초대 코드를 보고 만들 수 있습니다. 관리자는 초대 권한을 함께 받습니다.', 'Only members you give the invite permission see and make the class code, join link and invite codes. Admins get it with the role.')}</p>` : ''}
          <ul class="wsg-list" data-wsg-members>${d.members.map(memberRow).join('')}</ul></section>
        ${manager ? `<form class="wsg-panel" data-wsg-settings aria-labelledby="wsg-set-h"><h4 id="wsg-set-h">${tr('설정', 'Settings')}</h4>
          ${owner ? `<label>${tr('그룹 이름', 'Group name')}<input name="name" maxlength="60" required value="${esc(g.name)}"></label>` : ''}
          <label>${tr('소개', 'Description')}<textarea name="description" maxlength="300" rows="2">${esc(g.description)}</textarea></label>
          <label class="wsg-check"><input type="checkbox" name="approval"${g.approval ? ' checked' : ''}> ${tr('참여 승인 필요 (코드로 들어오면 요청으로 받습니다)', 'Require approval (a code sends a request)')}</label>
          ${owner ? `<label class="wsg-check"><input type="checkbox" name="legacy_code"${g.legacy_code ? ' checked' : ''}> ${tr('기존 6자리 학급 코드로도 참여 허용', 'Also accept the six-letter class code')}</label>` : ''}
          <div class="wsg-acts"><button type="submit" class="ws-btn pri">${tr('저장', 'Save')}</button></div></form>` : ''}
        ${owner ? `<section class="wsg-panel wsg-danger" aria-labelledby="wsg-own-h"><h4 id="wsg-own-h">${tr('소유권과 삭제', 'Ownership and deletion')}</h4>
          ${others.length ? `<div class="wsg-row"><label style="flex:1 1 180px">${tr('소유권 넘기기', 'Transfer ownership to')}<select data-wsg-heir>${others.map(m => `<option value="${esc(m.nickname)}">${esc(m.nickname)} · ${roleName(m.role)}</option>`).join('')}</select></label><button type="button" class="ws-btn" data-wsg-transfer>${tr('넘기기', 'Transfer')}</button></div>` : ''}
          <div class="wsg-row"><label style="flex:1 1 180px">${tr(`삭제하려면 그룹 이름 "${esc(g.name)}"을 입력하세요`, `Type "${esc(g.name)}" to delete the group`)}<input data-wsg-confirm-name autocomplete="off"></label><button type="button" class="ws-btn bad" data-wsg-delete disabled>${tr('그룹 삭제', 'Delete group')}</button></div>
          <p class="wsg-note">${tr('삭제하면 멤버 모두 접근할 수 없고 공유 목록이 사라집니다. 각자의 파일은 보관함에 남습니다.', 'Deleting removes everyone\'s access and the shared list. Each member\'s own files stay in their storage.')}</p></section>`
          : `<div><button type="button" class="ws-btn" data-wsg-leave>${tr('그룹 나가기', 'Leave group')}</button></div>`}`;
      const st = box.querySelector('[data-wsg-status]');
      const act = async (fn, done) => { try { const r = await fn(); if (done !== false) paintDetail(typeof done === 'function' ? done(r) : done || ''); return r; } catch (e) { st.textContent = message(e); } };
      const q = (sel, fn) => box.querySelectorAll(sel).forEach(fn);
      const member = n => G + '/' + g.id + '/members/' + encodeURIComponent(n);
      q('[data-wsg-role]', s => s.onchange = () => act(() => api('PATCH', member(s.dataset.wsgRole), {role: s.value}), tr('역할을 바꿨습니다.', 'Role changed.')));
      q('[data-wsg-perm]', c => c.onchange = () => act(() => api('PATCH', member(c.dataset.wsgPerm), {can_invite: c.checked}),
        c.checked ? tr('초대 권한을 줬습니다.', 'Invite permission given.') : tr('초대 권한을 거뒀습니다.', 'Invite permission taken back.')));
      q('[data-wsg-remove]', b => b.onclick = () => {
        const n = b.dataset.wsgRemove;
        if (!window.confirm(tr(`${n} 님을 그룹에서 내보낼까요? 바로 접근할 수 없게 되고, 이 그룹에 공유한 자료도 내려갑니다.`, `Remove ${n}? They lose access at once and their shares to this group are withdrawn.`))) return;
        act(() => api('DELETE', member(n)), tr('내보냈습니다.', 'Removed.'));
      });
      q('[data-wsg-approve]', b => b.onclick = () => act(() => api('POST', G + '/' + g.id + '/requests/' + encodeURIComponent(b.dataset.wsgApprove), {approve: true}), tr('승인했습니다.', 'Approved.')));
      q('[data-wsg-deny]', b => b.onclick = () => act(() => api('POST', G + '/' + g.id + '/requests/' + encodeURIComponent(b.dataset.wsgDeny), {approve: false}), tr('거절했습니다.', 'Declined.')));
      q('[data-wsg-revoke]', b => b.onclick = () => {
        if (!window.confirm(tr('이 초대 코드를 취소할까요? 더는 이 코드로 참여할 수 없습니다.', 'Revoke this code? It will stop working.'))) return;
        act(() => api('DELETE', G + '/' + g.id + '/invites/' + b.dataset.wsgRevoke), tr('초대 코드를 취소했습니다.', 'Code revoked.'));
      });
      q('[data-wsg-regen]', b => b.onclick = () => act(() => api('POST', G + '/' + g.id + '/invites/' + b.dataset.wsgRegen + '/regenerate', {}), false).then(r => { if (r) { paintDetail(); showCode(g, r); } }));
      box.querySelector('[data-wsg-invite]')?.addEventListener('click', () => inviteDialog(g));
      const settings = box.querySelector('[data-wsg-settings]');
      if (settings) settings.onsubmit = event => {
        event.preventDefault();
        const f = settings.elements, change = {description: f.description.value, approval: f.approval.checked};
        if (owner) { change.name = f.name.value; change.legacy_code = f.legacy_code.checked; }
        act(() => api('PATCH', G + '/' + g.id, change), tr('저장했습니다.', 'Saved.'));
      };
      box.querySelector('[data-wsg-transfer]')?.addEventListener('click', () => {
        const n = box.querySelector('[data-wsg-heir]').value;
        if (!window.confirm(tr(`소유권을 ${n} 님에게 넘길까요? 나는 관리자가 됩니다.`, `Make ${n} the owner? You become an admin.`))) return;
        act(() => api('POST', G + '/' + g.id + '/transfer', {nickname: n}), tr(`${n} 님이 소유자가 되었습니다.`, `${n} is now the owner.`));
      });
      const typed = box.querySelector('[data-wsg-confirm-name]'), del = box.querySelector('[data-wsg-delete]');
      if (typed) typed.oninput = () => { del.disabled = typed.value.trim() !== g.name; };
      if (del) del.onclick = async () => {
        try { await api('DELETE', G + '/' + g.id + '?confirm=' + encodeURIComponent(typed.value.trim())); onGone(tr('그룹을 삭제했습니다.', 'Group deleted.')); }
        catch (e) { st.textContent = message(e); }
      };
      box.querySelector('[data-wsg-leave]')?.addEventListener('click', async () => {
        if (!window.confirm(tr(`"${g.name}" 그룹에서 나갈까요? 다시 들어오려면 초대 코드가 필요합니다.`, `Leave "${g.name}"? You will need a code to come back.`))) return;
        try { await api('POST', G + '/' + g.id + '/leave', {}); onGone(tr('그룹에서 나왔습니다.', 'You left the group.')); }
        catch (e) { st.textContent = message(e); }
      });
    }

    /* ── a new invite code: expiry and uses, then the code and its link, shown once ── */
    function inviteDialog(g) {
      const dialog = document.createElement('dialog');
      dialog.className = 'wsg-dialog';
      dialog.innerHTML = `<form><h2>${tr('초대 코드 만들기', 'New invite code')}</h2><p class="wsg-note">${esc(g.name)}</p>
        <label>${tr('유효 기간', 'Expires')}<select name="expires"><option value="1d">${tr('1일', '1 day')}</option><option value="7d" selected>${tr('7일', '7 days')}</option><option value="never">${tr('만료 없음', 'Never')}</option></select></label>
        <label>${tr('사용 횟수', 'Uses')}<select name="max_uses"><option value="1">${tr('1회', 'Once')}</option><option value="10">${tr('10회', '10 times')}</option><option value="50" selected>${tr('50회', '50 times')}</option><option value="">${tr('제한 없음', 'Unlimited')}</option></select></label>
        ${g.approval ? `<p class="wsg-note">🔒 ${tr('참여 승인이 켜져 있어 코드를 입력하면 참여 요청이 됩니다.', 'Approval is on: the code sends a request.')}</p>` : ''}
        <p role="alert"></p><div class="wsg-acts"><button type="submit" class="ws-btn pri">${tr('만들기', 'Create')}</button><button type="button" class="ws-btn ghost" data-close>${tr('닫기', 'Close')}</button></div></form>`;
      const form = dialog.querySelector('form');
      dialog.onclose = () => dialog.remove();
      dialog.querySelector('[data-close]').onclick = () => dialog.close();
      form.onsubmit = async event => {
        event.preventDefault();
        const f = form.elements, button = form.querySelector('[type=submit]');
        button.disabled = true;
        try {
          const r = await api('POST', G + '/' + g.id + '/invites', {expires: f.expires.value, max_uses: f.max_uses.value ? Number(f.max_uses.value) : null});
          dialog.close();
          paintDetail();
          showCode(g, r);
        } catch (e) { form.querySelector('[role=alert]').textContent = message(e); button.disabled = false; }
      };
      root.append(dialog);
      dialog.showModal?.();
    }
    function showCode(g, {code, invite}) {
      const link = new URL('/#/classes?invite=' + encodeURIComponent(code), invitePage || location.href).href;
      const dialog = document.createElement('dialog');
      dialog.className = 'wsg-dialog';
      dialog.innerHTML = `<form method="dialog"><h2>${tr('초대 코드', 'Invite code')}</h2><p class="wsg-note">${esc(g.name)} · ${invite.expires_at ? tr(`${date(invite.expires_at)}까지`, `until ${date(invite.expires_at)}`) : tr('만료 없음', 'No expiry')} · ${invite.max_uses == null ? tr('사용 제한 없음', 'Unlimited uses') : tr(`${invite.max_uses}회`, `${invite.max_uses} uses`)}</p>
        <output class="wsg-code" data-wsg-code>${esc(code)}</output>
        <label>${tr('초대 링크', 'Invite link')}<input readonly data-wsg-link value="${esc(link)}"></label>
        <p class="wsg-note">${tr('코드만 알려 줘도 학급·워크샵의 "학급 참여"에서 들어올 수 있습니다. 이 창을 닫으면 코드를 다시 볼 수 없습니다.', 'The code alone is enough: members enter it under "Join" on the classes page. It will not be shown again after you close this.')}</p>
        <p role="status"></p><div class="wsg-acts"><button type="button" class="ws-btn pri" data-copy="code">${tr('코드 복사', 'Copy code')}</button><button type="button" class="ws-btn" data-copy="link">${tr('링크 복사', 'Copy link')}</button><button class="ws-btn ghost">${tr('닫기', 'Close')}</button></div></form>`;
      dialog.onclose = () => dialog.remove();
      dialog.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
        const value = b.dataset.copy === 'code' ? code : link, out = dialog.querySelector('[role=status]');
        try { await navigator.clipboard.writeText(value); out.textContent = tr('복사했습니다.', 'Copied.'); }
        catch { const field = dialog.querySelector('[data-wsg-link]'); field.value = value; field.focus(); field.select(); out.textContent = tr('선택된 내용을 복사해 주세요.', 'Copy the selected text.'); }
      });
      root.append(dialog);
      dialog.showModal?.();
    }
  };
  Object.assign(window.HL_WS_CLASS_STORAGE, {route, formatCode, codeOk});
})();
