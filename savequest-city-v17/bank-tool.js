/* Fictional deposit sandbox. All balances are integer hundredths of practice units. */
const SaveQuestDepositModel = (() => {
  const STARTING_FUNDS_CENTS = 20000;
  const MAX_CENTS = 1000000000;
  const MAX_MONTH = 1000000;
  const HISTORY_LIMIT = 30;
  const offers = Object.freeze([
    Object.freeze({id:'short', name:'Short', annualRateBasisPoints:800, termMonths:3}),
    Object.freeze({id:'long', name:'Long', annualRateBasisPoints:1200, termMonths:12})
  ]);
  const offerFor = id => offers.find(offer => offer.id === id) || null;
  const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  const clone = state => ({...state, activeDeposit:state.activeDeposit ? {...state.activeDeposit} : null, history:state.history.map(event => ({...event}))});
  const interest = (principalCents, offer, months) => Math.round(principalCents * offer.annualRateBasisPoints * months / 120000);

  function initialState() {
    return {version:1, walletCents:STARTING_FUNDS_CENTS, earnedInterestCents:0, externalFlowCents:0, month:0,
      nextDepositId:1, nextEventId:2, activeDeposit:null, unlockRecorded:false,
      history:[{id:1, kind:'starting-funds', month:0, amountCents:STARTING_FUNDS_CENTS}]};
  }

  // Persisted data is whitelisted and checked as one balance sheet. Invalid saves
  // restart this isolated sandbox; they never become cash in the city economy.
  function restore(raw) {
    const fresh = () => initialState();
    if (!raw || typeof raw !== 'object' || raw.version !== 1 ||
      !integer(raw.walletCents,0,MAX_CENTS) || !integer(raw.earnedInterestCents,0,MAX_CENTS-STARTING_FUNDS_CENTS) ||
      !integer(raw.month,0,MAX_MONTH) || !integer(raw.nextDepositId,1,Number.MAX_SAFE_INTEGER-1) ||
      !integer(raw.nextEventId,2,Number.MAX_SAFE_INTEGER-1) || typeof raw.unlockRecorded !== 'boolean' ||
      !Array.isArray(raw.history)) return fresh();
    if (!raw.unlockRecorded && (raw.nextDepositId !== 1 || raw.nextEventId !== 2 || raw.month !== 0)) return fresh();

    const externalFlowCents = raw.externalFlowCents === undefined ? 0 : raw.externalFlowCents;
    if (!integer(externalFlowCents,-MAX_CENTS,MAX_CENTS)) return fresh();
    let activeDeposit = null;
    if (raw.activeDeposit !== null) {
      const deposit = raw.activeDeposit;
      const offer = deposit && offerFor(deposit.offerId);
      if (!offer || !integer(deposit.id,1,raw.nextDepositId-1) ||
        !integer(deposit.principalCents,100,MAX_CENTS) || deposit.principalCents % 100 !== 0 ||
        !integer(deposit.openedMonth,0,raw.month) || deposit.openedMonth+offer.termMonths > MAX_MONTH ||
        raw.month-deposit.openedMonth >= offer.termMonths || raw.nextEventId > Number.MAX_SAFE_INTEGER-3 ||
        !raw.unlockRecorded) return fresh();
      activeDeposit = {id:deposit.id, offerId:offer.id, principalCents:deposit.principalCents, openedMonth:deposit.openedMonth};
    }
    if (raw.walletCents + (activeDeposit ? activeDeposit.principalCents : 0) + externalFlowCents !== STARTING_FUNDS_CENTS + raw.earnedInterestCents ||
      (!raw.unlockRecorded && raw.earnedInterestCents !== 0)) return fresh();
    if (activeDeposit) {
      const promisedInterest = interest(activeDeposit.principalCents,offerFor(activeDeposit.offerId),offerFor(activeDeposit.offerId).termMonths);
      if (raw.walletCents+activeDeposit.principalCents+promisedInterest > MAX_CENTS ||
        STARTING_FUNDS_CENTS+raw.earnedInterestCents+promisedInterest > MAX_CENTS) return fresh();
    }

    const history = [];
    const seen = new Set();
    let lastId = 0, lastMonth = 0, unlocks = 0, recordedIncome = 0;
    for (const item of raw.history.slice(-HISTORY_LIMIT)) {
      if (!item || typeof item !== 'object' || !integer(item.id,lastId+1,raw.nextEventId-1) ||
        !integer(item.month,lastMonth,raw.month) || !integer(item.amountCents,0,MAX_CENTS)) return fresh();
      const event = {id:item.id, kind:item.kind, month:item.month, amountCents:item.amountCents};
      if (item.kind === 'starting-funds') {
        if (item.id !== 1 || item.month !== 0 || item.amountCents !== STARTING_FUNDS_CENTS) return fresh();
      } else if (item.kind === 'learning-unlock') {
        if (item.amountCents !== 0 || !raw.unlockRecorded || ++unlocks > 1) return fresh();
      } else if (['investment-out','investment-in'].includes(item.kind)) {
        if (item.amountCents <= 0 || !raw.unlockRecorded) return fresh();
      } else if (['deposit-transfer','early-close','maturity-return','interest-income'].includes(item.kind)) {
        const offer = offerFor(item.offerId);
        if (!offer || !integer(item.depositId,1,raw.nextDepositId-1) || item.amountCents <= 0) return fresh();
        const key = item.depositId + ':' + (['early-close','maturity-return'].includes(item.kind) ? 'return' : item.kind);
        if (seen.has(key)) return fresh();
        seen.add(key);
        event.depositId = item.depositId;
        event.offerId = offer.id;
        if (item.kind === 'interest-income') {
          if (!integer(item.principalCents,100,MAX_CENTS) || item.principalCents % 100 !== 0 ||
            item.amountCents !== interest(item.principalCents,offer,offer.termMonths)) return fresh();
          event.principalCents = item.principalCents;
          recordedIncome += item.amountCents;
        } else if (item.amountCents % 100 !== 0) return fresh();
        if (activeDeposit && activeDeposit.id === item.depositId &&
          (item.kind !== 'deposit-transfer' || item.amountCents !== activeDeposit.principalCents || item.offerId !== activeDeposit.offerId)) return fresh();
      } else return fresh();
      history.push(event);
      lastId = item.id;
      lastMonth = item.month;
    }
    if (recordedIncome > raw.earnedInterestCents || (!raw.unlockRecorded && history.some(event => event.kind !== 'starting-funds'))) return fresh();
    return {version:1, walletCents:raw.walletCents, earnedInterestCents:raw.earnedInterestCents, externalFlowCents, month:raw.month,
      nextDepositId:raw.nextDepositId, nextEventId:raw.nextEventId, activeDeposit,
      unlockRecorded:raw.unlockRecorded, history};
  }

  function addEvent(state, details) {
    state.history.push({id:state.nextEventId++, month:state.month, ...details});
    state.history = state.history.slice(-HISTORY_LIMIT);
  }

  function preview(principalCents, offerId, elapsedMonths=0) {
    const offer = offerFor(offerId);
    if (!offer || !integer(principalCents,100,MAX_CENTS) || !integer(elapsedMonths,0,offer.termMonths)) return null;
    const interestAtMaturityCents = interest(principalCents,offer,offer.termMonths);
    return {principalCents, interestAtMaturityCents, maturityCents:principalCents+interestAtMaturityCents,
      pendingInterestCents:interest(principalCents,offer,elapsedMonths),
      closeNowCents:principalCents+(elapsedMonths === offer.termMonths ? interestAtMaturityCents : 0)};
  }

  function validateAmount(state, amount) {
    const value = typeof amount === 'string' && amount.trim() !== '' ? Number(amount) : amount;
    if (!Number.isSafeInteger(value) || value <= 0) return 'Enter a positive whole number of practice units.';
    if (value > Math.floor(state.walletCents/100)) return 'Use an amount no greater than the available simulation balance.';
    return null;
  }

  function unlock(raw) {
    const state = restore(raw);
    if (state.unlockRecorded) return {state, changed:false, error:null};
    state.unlockRecorded = true;
    addEvent(state,{kind:'learning-unlock', amountCents:0});
    return {state, changed:true, error:null};
  }

  function openDeposit(raw, offerId, amount) {
    const state = restore(raw), offer = offerFor(offerId);
    if (!state.unlockRecorded) return {state, error:'Complete Bank & savings to unlock virtual deposits.'};
    if (state.activeDeposit) return {state, error:'Close the current deposit before opening another.'};
    if (!offer) return {state, error:'Choose one of the two fictional offers.'};
    const error = validateAmount(state,amount);
    if (error) return {state,error};
    const principalCents = Number(amount)*100;
    if (STARTING_FUNDS_CENTS+state.earnedInterestCents+interest(principalCents,offer,offer.termMonths) > MAX_CENTS ||
      state.walletCents+interest(principalCents,offer,offer.termMonths) > MAX_CENTS || state.month+offer.termMonths > MAX_MONTH ||
      state.nextDepositId >= Number.MAX_SAFE_INTEGER-1 || state.nextEventId > Number.MAX_SAFE_INTEGER-4) {
      return {state,error:'This sandbox has reached its simulation limit.'};
    }
    const deposit = {id:state.nextDepositId++, offerId:offer.id, principalCents, openedMonth:state.month};
    state.walletCents -= principalCents;
    state.activeDeposit = deposit;
    addEvent(state,{kind:'deposit-transfer', depositId:deposit.id, offerId:offer.id, amountCents:principalCents});
    return {state,error:null};
  }

  function settle(state, early) {
    const deposit = state.activeDeposit, offer = offerFor(deposit.offerId);
    state.activeDeposit = null; // Clear first so this principal can only be returned once.
    state.walletCents += deposit.principalCents;
    addEvent(state,{kind:early ? 'early-close' : 'maturity-return', depositId:deposit.id, offerId:offer.id, amountCents:deposit.principalCents});
    const interestCents = early ? 0 : interest(deposit.principalCents,offer,offer.termMonths);
    if (!early) {
      state.walletCents += interestCents;
      state.earnedInterestCents += interestCents;
      addEvent(state,{kind:'interest-income', depositId:deposit.id, offerId:offer.id, amountCents:interestCents, principalCents:deposit.principalCents});
    }
    return {depositId:deposit.id, offerId:offer.id, principalCents:deposit.principalCents, interestCents, early};
  }

  function advanceMonth(raw) {
    const state = restore(raw);
    if (!state.activeDeposit) return {state,error:'There is no active deposit to advance.'};
    state.month += 1;
    const offer = offerFor(state.activeDeposit.offerId);
    const settlement = state.month-state.activeDeposit.openedMonth === offer.termMonths ? settle(state,false) : null;
    return {state,error:null,settlement};
  }

  function closeDeposit(raw, depositId) {
    const state = restore(raw);
    if (!state.activeDeposit || state.activeDeposit.id !== depositId) return {state,error:'This deposit has already been closed.'};
    return {state,error:null,settlement:settle(state,true)};
  }

  function exchange(raw, deltaCents) {
    const state = restore(raw);
    if (!state.unlockRecorded || !integer(deltaCents,-MAX_CENTS,MAX_CENTS) || deltaCents === 0)
      return {state,error:'Invalid simulation transfer.'};
    const wallet = state.walletCents + deltaCents, flow = state.externalFlowCents - deltaCents;
    const pending = state.activeDeposit ? state.activeDeposit.principalCents + interest(state.activeDeposit.principalCents,offerFor(state.activeDeposit.offerId),offerFor(state.activeDeposit.offerId).termMonths) : 0;
    if (!integer(wallet,0,MAX_CENTS) || wallet+pending > MAX_CENTS || !integer(flow,-MAX_CENTS,MAX_CENTS) || state.nextEventId >= Number.MAX_SAFE_INTEGER-1)
      return {state,error:'There is not enough available money, or the simulation limit was reached.'};
    state.walletCents = wallet;
    state.externalFlowCents = flow;
    addEvent(state,{kind:deltaCents < 0 ? 'investment-out' : 'investment-in',amountCents:Math.abs(deltaCents)});
    return {state,error:null};
  }

  return Object.freeze({offers, STARTING_FUNDS_CENTS, HISTORY_LIMIT, initialState, restore,
    preview, validateAmount, unlock, openDeposit, advanceMonth, closeDeposit, exchange,
    getOffer:offerFor, getState:clone,
    conserved:state => state.walletCents+(state.activeDeposit ? state.activeDeposit.principalCents : 0)+(state.externalFlowCents||0) === STARTING_FUNDS_CENTS+state.earnedInterestCents});
})();

function createBankDepositTool(root, options={}) {
  const dialog = root.querySelector('#sqd-dialog');
  if (!dialog) throw new Error('Virtual deposit dialog #sqd-dialog is missing.');
  const model = SaveQuestDepositModel;
  let state = model.restore(options.initialState);
  let draftOffer = 'short', draftTouched = false, closingDepositId = null, notice = '';
  const $ = id => dialog.querySelector('#'+id);
  const isUnlocked = () => typeof options.isUnlocked === 'function' && options.isUnlocked();
  const changed = () => { if (typeof options.onChange === 'function') options.onChange(); };
  const money = cents => (cents/100).toLocaleString('en-US',{minimumFractionDigits:cents%100 ? 2 : 0, maximumFractionDigits:2});
  const defaultAmount = () => String(Math.max(1,Math.min(100,Math.floor(state.walletCents/100))));

  // This template is static. Restored data is rendered through textContent only.
  dialog.innerHTML = `
    <div class="sqm-top"><span>BANK &amp; SAVINGS · VIRTUAL DEPOSIT</span><button type="button" class="sqb-close sqd-close" data-sqd-action="dismiss" aria-label="Close virtual deposit">×</button></div>
    <h3 id="sqd-title">Try your first deposit.</h3>
    <p class="sqd-intro">Fictional offers and practice units. No real money is used.</p>
    <div class="sqd-balances"><div><span>Available in simulation</span><strong id="sqd-wallet"></strong></div><div><span>Interest paid</span><strong id="sqd-interest-paid"></strong></div></div>
    <p class="sqd-funds-note">Shared simulation wallet: <strong>200</strong> starting units across deposits, bonds, shares and funds. Lesson practice is separate. Unlocking a tool adds no cash.</p>
    <p id="sqd-notice" class="sqd-notice" role="status" aria-live="polite" hidden></p>
    <div id="sqd-form">
      <fieldset class="sqd-offers"><legend>Choose an offer</legend>
        <label class="sqd-offer"><input type="radio" name="sqd-offer" value="short" checked><span><strong>Short</strong><b>8% <small>per year</small></b><small>3 months · fixed rate</small></span></label>
        <label class="sqd-offer"><input type="radio" name="sqd-offer" value="long"><span><strong>Long</strong><b>12% <small>per year</small></b><small>12 months · fixed rate</small></span></label>
      </fieldset>
      <div class="sqd-amount-row"><label for="sqd-amount">Amount to deposit <small>Whole practice units</small></label><input id="sqd-amount" type="number" min="1" step="1" inputmode="numeric" aria-describedby="sqd-amount-error"></div>
      <p id="sqd-amount-error" class="sqd-error" aria-live="polite"></p>
    </div>
    <section id="sqd-active" class="sqd-active" aria-labelledby="sqd-active-title" hidden>
      <div class="sqd-active-heading"><h4 id="sqd-active-title"></h4><span id="sqd-month"></span></div>
      <div class="sqd-time-track" role="progressbar" aria-label="Deposit term completed" aria-valuemin="0" id="sqd-time-progress"><span id="sqd-time-fill"></span></div>
      <div class="sqd-pending"><span>Accrued so far · unpaid</span><strong id="sqd-pending"></strong></div>
      <p>Accrued interest is not in your wallet. It is paid only when the full term ends.</p>
    </section>
    <section class="sqd-contract" aria-labelledby="sqd-contract-title">
      <h4 id="sqd-contract-title">Check the terms</h4>
      <dl class="sqd-terms">
        <div><dt>Principal</dt><dd id="sqd-term-principal"></dd></div>
        <div><dt>Term</dt><dd id="sqd-term-duration"></dd></div>
        <div><dt>Rate</dt><dd id="sqd-term-rate"></dd></div>
        <div><dt>Interest payment</dt><dd>At maturity</dd></div>
        <div><dt>Compounding</dt><dd>None</dd></div>
        <div><dt>Top-ups / partial withdrawals</dt><dd>Not allowed</dd></div>
        <div><dt>Early closure</dt><dd>Original principal only; no interest</dd></div>
      </dl>
      <div class="sqd-outcomes"><div><span>At maturity</span><strong id="sqd-maturity"></strong><small id="sqd-maturity-note"></small></div><div><span>Close now</span><strong id="sqd-close-now"></strong><small>Only the original principal</small></div></div>
      <p class="sqd-time-note">Accelerated teaching time: 12 equal months make one year. No taxes or fees.</p>
    </section>
    <div id="sqd-form-actions" class="sqd-actions"><button type="button" class="sqb-primary" data-sqd-action="open" id="sqd-confirm-open">Open virtual deposit</button></div>
    <div id="sqd-active-actions" class="sqd-actions" hidden><button type="button" class="sqb-primary" data-sqd-action="advance">Advance 1 month</button><button type="button" class="sqd-secondary" data-sqd-action="review-close">Close early</button></div>
    <section id="sqd-close-review" class="sqd-close-review" aria-labelledby="sqd-close-review-title" hidden><h4 id="sqd-close-review-title">Close this deposit early?</h4><p id="sqd-close-review-copy"></p><div class="sqd-actions"><button type="button" class="sqd-secondary" data-sqd-action="cancel-close">Keep deposit</button><button type="button" class="sqb-primary" data-sqd-action="confirm-close">Close deposit</button></div></section>
    <section class="sqd-history" aria-labelledby="sqd-history-title"><h4 id="sqd-history-title">Simulation history</h4><p>Transfers, interest income and learning milestones are shown separately.</p><ol id="sqd-history"></ol></section>`;

  $('sqd-amount').value = defaultAmount();

  function renderHistory() {
    const list = $('sqd-history');
    list.replaceChildren();
    for (const event of [...state.history].reverse()) {
      const offer = model.getOffer(event.offerId);
      const labels = {'starting-funds':'Starting simulation funds','learning-unlock':'Deposits unlocked',
        'deposit-transfer':'Transfer to '+(offer ? offer.name : '')+' deposit','early-close':'Principal returned · closed early',
        'maturity-return':'Principal returned · '+(offer ? offer.name : '')+' matured','interest-income':'Interest income',
        'investment-out':'Transfer to market instrument','investment-in':'Market proceeds / income'};
      const item = document.createElement('li');
      item.className = 'sqd-history-'+event.kind;
      const copy = document.createElement('span'), label = document.createElement('strong'), meta = document.createElement('small');
      label.textContent = labels[event.kind];
      meta.textContent = event.kind === 'learning-unlock' ? 'Learning milestone · no cash reward' : 'Simulation month '+event.month;
      copy.append(label,meta);
      const amount = document.createElement('span');
      amount.className = 'sqd-history-amount';
      amount.textContent = event.kind === 'learning-unlock' ? 'Unlocked' : (['deposit-transfer','investment-out'].includes(event.kind) ? '−' : '+')+money(event.amountCents);
      item.append(copy,amount);
      list.append(item);
    }
  }

  function renderPreview() {
    const deposit = state.activeDeposit;
    const offer = model.getOffer(deposit ? deposit.offerId : draftOffer);
    const error = deposit ? null : model.validateAmount(state,$('sqd-amount').value);
    const principalCents = deposit ? deposit.principalCents : error ? null : Number($('sqd-amount').value)*100;
    const elapsed = deposit ? state.month-deposit.openedMonth : 0;
    const calculation = principalCents === null ? null : model.preview(principalCents,offer.id,elapsed);
    $('sqd-term-principal').textContent = calculation ? money(calculation.principalCents) : 'Enter an amount';
    $('sqd-term-duration').textContent = offer.termMonths+' months';
    $('sqd-term-rate').textContent = offer.annualRateBasisPoints/100+'% per year · fixed';
    $('sqd-maturity').textContent = calculation ? money(calculation.maturityCents) : '—';
    $('sqd-maturity-note').textContent = calculation ? 'Principal + '+money(calculation.interestAtMaturityCents)+' interest' : 'Enter an amount to preview';
    $('sqd-close-now').textContent = calculation ? money(calculation.closeNowCents) : '—';
    $('sqd-amount-error').textContent = draftTouched && error ? error : '';
    $('sqd-amount').setAttribute('aria-invalid',String(!!(draftTouched && error)));
    $('sqd-confirm-open').disabled = !!error || !isUnlocked();
    if (deposit) {
      $('sqd-pending').textContent = money(calculation.pendingInterestCents);
      $('sqd-close-review-copy').textContent = 'You will receive '+money(deposit.principalCents)+' of original principal. No interest will be paid; the '+money(calculation.pendingInterestCents)+' accrued so far will be forfeited.';
    }
  }

  function render() {
    const deposit = state.activeDeposit;
    $('sqd-title').textContent = deposit ? 'Your money has a timetable.' : 'Try a virtual deposit.';
    $('sqd-wallet').textContent = money(state.walletCents);
    $('sqd-interest-paid').textContent = money(state.earnedInterestCents);
    $('sqd-notice').textContent = notice;
    $('sqd-notice').hidden = !notice;
    $('sqd-form').hidden = !!deposit;
    $('sqd-active').hidden = !deposit;
    $('sqd-form-actions').hidden = !!deposit;
    $('sqd-active-actions').hidden = !deposit || closingDepositId !== null;
    $('sqd-close-review').hidden = !deposit || closingDepositId !== deposit.id;
    $('sqd-amount').max = String(Math.floor(state.walletCents/100));
    for (const input of dialog.querySelectorAll('input[name="sqd-offer"]')) input.checked = input.value === draftOffer;
    if (deposit) {
      const offer = model.getOffer(deposit.offerId), elapsed = state.month-deposit.openedMonth;
      $('sqd-active-title').textContent = offer.name+' deposit · '+money(deposit.principalCents);
      $('sqd-month').textContent = 'Month '+elapsed+' of '+offer.termMonths;
      $('sqd-time-progress').setAttribute('aria-valuemax',String(offer.termMonths));
      $('sqd-time-progress').setAttribute('aria-valuenow',String(elapsed));
      $('sqd-time-fill').style.width = elapsed/offer.termMonths*100+'%';
    }
    renderPreview();
    renderHistory();
  }

  function commit(result, message) {
    if (result.error) { notice = result.error; render(); return; }
    state = result.state;
    closingDepositId = null;
    notice = message;
    if (!state.activeDeposit) { draftTouched = false; $('sqd-amount').value = defaultAmount(); }
    render();
    changed();
  }

  dialog.addEventListener('input',event => {
    if (event.target.id !== 'sqd-amount') return;
    draftTouched = true;
    renderPreview();
  });
  dialog.addEventListener('change',event => {
    if (event.target.name !== 'sqd-offer' || !model.getOffer(event.target.value)) return;
    draftOffer = event.target.value;
    renderPreview();
  });
  dialog.addEventListener('click',event => {
    const button = event.target.closest('[data-sqd-action]');
    if (!button || !dialog.contains(button)) return;
    const action = button.dataset.sqdAction;
    if (action === 'dismiss') { dialog.close(); return; }
    if (!isUnlocked()) return;
    if (action === 'open') {
      draftTouched = true;
      const result = model.openDeposit(state,draftOffer,$('sqd-amount').value);
      commit(result,result.error ? '' : money(result.state.activeDeposit.principalCents)+' transferred from your simulation wallet into the '+model.getOffer(draftOffer).name+' deposit. This is a transfer, not spending.');
    } else if (action === 'advance' && state.activeDeposit) {
      const result = model.advanceMonth(state), settlement = result.settlement;
      const message = settlement ? model.getOffer(settlement.offerId).name+' deposit matured. '+money(settlement.principalCents)+' principal and '+money(settlement.interestCents)+' interest were paid to your simulation wallet.' : 'One equal teaching month passed. Interest is still unpaid until maturity.';
      commit(result,message);
    } else if (action === 'review-close' && state.activeDeposit) {
      closingDepositId = state.activeDeposit.id;
      render();
      dialog.querySelector('[data-sqd-action="cancel-close"]').focus();
    } else if (action === 'cancel-close') {
      closingDepositId = null;
      render();
      dialog.querySelector('[data-sqd-action="review-close"]').focus();
    } else if (action === 'confirm-close' && closingDepositId !== null) {
      const result = model.closeDeposit(state,closingDepositId);
      commit(result,result.error ? '' : money(result.settlement.principalCents)+' principal returned to your simulation wallet. The deposit closed early, so no interest was paid.');
    }
  });
  dialog.addEventListener('close',() => { closingDepositId = null; });
  render(); // Reading a save never triggers persistence.

  return {
    open() {
      if (!isUnlocked()) return false;
      const result = model.unlock(state);
      state = result.state;
      notice = result.changed ? 'Deposits unlocked. Your 200 starting simulation funds are ready to try.' : '';
      closingDepositId = null;
      render();
      if (!dialog.open) dialog.showModal();
      if (result.changed) changed();
      return true;
    },
    close() { if (dialog.open) dialog.close(); },
    getState() { return model.getState(state); },
    exchange(deltaCents, notify=true) {
      if (!(typeof options.canTransfer==='function'?options.canTransfer():isUnlocked())) return {error:'Complete a financial module first.'};
      const result = model.exchange(model.unlock(state).state,deltaCents);
      if (result.error) return {error:result.error};
      state = result.state;
      notice = '';
      render();
      if (notify) changed();
      return {error:null};
    },
    restore(value) {
      const restored = model.restore(value);
      if (!isUnlocked() && dialog.open) dialog.close();
      if (JSON.stringify(restored) === JSON.stringify(model.restore(state))) return;
      state = restored;
      closingDepositId = null;
      draftTouched = false;
      notice = '';
      $('sqd-amount').value = defaultAmount();
      render();
      if (dialog.open && !isUnlocked()) dialog.close();
    }
  };
}

globalThis.SaveQuestDepositModel = SaveQuestDepositModel;
globalThis.createBankDepositTool = createBankDepositTool;
