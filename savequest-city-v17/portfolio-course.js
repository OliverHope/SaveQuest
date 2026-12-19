/* Module 5: fictional teaching scenarios. No taxes, commissions or fund expenses. */
const SaveQuestPortfolioModel = Object.freeze({
  diversifiedValue(initial = 100, companies = 4, decline = 40) { return initial - initial / companies * decline / 100; },
  shares(deposit, fund) { const total = deposit + fund; return { total, deposit: total ? deposit / total * 100 : 0, fund: total ? fund / total * 100 : 0 }; },
  rebalanceTransfer(deposit = 100, fund = 150) { return (fund - deposit) / 2; },
  validateAllocation(rows, riskAcknowledged = false) {
    const fail = (code, message, total) => ({ valid: false, code, message, total });
    if (!Array.isArray(rows) || rows.length !== 3 || rows.some(row => row.amount === '' || !Number.isFinite(Number(row.amount)) || Number(row.amount) < 0)) return fail('amount', 'Enter a non-negative number for each of the three tasks.', 0);
    const total = rows.reduce((sum, row) => sum + Number(row.amount), 0);
    if (total > 200 + 0.000001) return fail('over-budget', 'The plan contains more money than you have. Reduce one of the amounts.', total);
    if (Number(rows[0].amount) < 60 || rows[0].destination !== 'cash') return fail('near-term', 'This 60 is needed in one week. Return it to available money so the purchase is covered.', total);
    if (Number(rows[1].amount) < 80 || !['cash', 'deposit'].includes(rows[1].destination)) return fail('six-month', 'The fund’s price in six months is unknown. Keep the 80 for this goal available or use the six-month deposit.', total);
    if (!['cash', 'deposit', 'fund'].includes(rows[2].destination)) return fail('destination', 'Choose where to keep the long-term part. Available money and the deposit are valid choices, too.', total);
    if (rows[2].destination === 'fund' && !riskAcknowledged) return fail('risk', 'Confirm that the fund can lose value, including over a long period.', total);
    if (Math.abs(total - 200) > 0.000001 || rows.some((row, i) => Math.abs(Number(row.amount) - [60, 80, 60][i]) > 0.000001)) return fail('task-amounts', 'Assign all 200 to the three tasks: 60 for one week, 80 for six months and 60 for the long term.', total);
    return { valid: true, code: 'valid', total, message: rows[2].destination === 'fund' ? 'Your 200 matches all three tasks. The nearest 60 stays available, the next 80 is preserved for its date, and you have acknowledged the fund’s risk.' : 'Your 200 matches all three tasks. Keeping the long-term part in available money or a deposit is a valid choice. You do not need to buy a fund or use every instrument.' };
  }
});

function createPortfolioCourse(root, options = {}) {
  const $ = id => root.querySelector('#' + id);
  const dialog = $('sq5-dialog'), body = $('sq5-body'), next = $('sq5-next'), back = $('sq5-back');
  const sessions = createSaveQuestCourseCache(options.sessionStore,'portfolio'), completedKeys = new Set();
  let ref = null, session = null, review = false;
  const key = value => String(value.key == null ? value.index : value.key);
  const para = text => '<p class="sqm-copy">' + text + '</p>';
  const ledger = rows => '<div class="sqm-ledger">' + rows.map(([label, value, cls = '']) => '<div class="sqm-ledger-row ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') + '</div>';
  const list = items => '<ul class="sqm-takeaways">' + items.map(text => '<li>' + text + '</li>').join('') + '</ul>';
  const terms = () => '<p class="sqm-copy"><small>Teaching conditions: all offers and events are fictional. Taxes, commissions and fund expenses are zero in these calculations.</small></p>';
  const summaries = [
    ['Check the assets inside a fund.', 'Check which holdings have the largest shares.', 'Look for events that could affect several assets at once.', 'Check the fund’s expenses. Its name alone does not explain its risk.'],
    ['Give each part of your money a purpose.', 'Decide when it will be needed.', 'Decide how important it is to preserve the amount.', 'Consider which changes in value you can accept. A long period does not guarantee a profit or recovery after a fall.'],
    ['Check whether goals and dates still fit.', 'Look at the current shares.', 'Decide whether a change is needed.', 'Consider access to money and transaction expenses. A planned review date or a large departure from your plan can prompt a check; every news item does not require a trade.']
  ];
  const quizzes = {
    '0:2': { title: 'What is the four-company set worth?', lead: 'Start with 100. Company A falls by 40%; the prices of B, C and D do not change. The second set held 25 in each company.', rows: [['All 100 in company A', '100 → 60'], ['25 each in A, B, C and D', '100 → ?']], answers: ['60', '90', '100'], correct: 1, feedback: ['Only the part in company A fell by 40%. The other three parts kept their value.', 'Company A: 25 × 60% = 15. The other parts: 25 + 25 + 25 = 75. Together: 15 + 75 = 90.', 'Spreading the money reduced the effect of the fall, but did not remove it. The part in company A lost 10.'] },
    '0:4': { title: 'Look inside the fund.', lead: 'Both teaching funds contain four companies in equal shares. Which depends more on problems shared by the gaming industry?', rows: [['Different Industries', 'Food · transport · communications · game development'], ['Game Companies', 'Four game developers']], answers: ['Game Companies.', 'Both equally: each has four companies.', 'Neither: several companies eliminate that risk.'], correct: 0, feedback: ['All four work in the same industry. One event can affect several companies. The number of holdings alone does not show how different their risks are.', 'Look at the businesses. In Different Industries, game development makes up only one of the four equal parts.', 'Companies can depend on the same customers, technology or rules. Shared risks remain.'] },
    '1:2': { title: 'Protect the purchase in one week.', lead: 'The first 60 is needed in one week. Losing any of this amount would prevent the purchase. Which option fits this task?', rows: [['Amount and date', '60 · in 1 week'], ['Condition', 'The full 60 must remain available']], answers: ['Keep 60 in the available game wallet or savings jar.', 'Buy shares and expect them to rise this week.', 'Buy a bond maturing in one year and expect to sell it in a week at the purchase price.'], correct: 0, feedback: ['The needed amount remains available on the purchase date. The other options depend on an unknown future selling price; a short-term goal leaves little room for a loss.', 'The price can fall in a week. You could then be short of money for the planned purchase.', 'Maturity in one year does not guarantee the selling price in one week.'] },
    '2:1': { title: 'Calculate the new shares.', lead: 'The deposit now holds 100 and the equity fund is worth 150. The total is 250. How is the money distributed now?', rows: [['Deposit', '100'], ['Equity fund', '150'], ['Total', '250', 'sqm-row-total']], answers: ['50% deposit · 50% fund', '40% deposit · 60% fund', '60% deposit · 40% fund'], correct: 1, feedback: ['That was the starting allocation. The fund grew, so it now makes up a larger part.', 'Deposit: 100 ÷ 250 = 40%. Fund: 150 ÷ 250 = 60%.', 'The larger amount is in the fund: 150 out of 250. Its share is 60%.'] },
    '2:3': { title: 'Return to this character’s chosen plan.', lead: 'The portfolio totals 250. Equal shares would be 125 each. Currently: deposit 100, fund 150. How much should move from the fund to the deposit?', rows: [['Chosen plan for this example', '50% deposit · 50% fund'], ['Fund sale', 'At the stated value; fractional units allowed'], ['Deposit', 'Top-ups allowed'], ['Transaction costs', 'Zero']], answers: ['25', '50', '100'], correct: 0, feedback: ['Sell 25 of the fund and add that 25 to the deposit. Deposit: 100 + 25 = 125. Fund: 150 − 25 = 125. Total: 250 + 0 = 250. The sale amount of 25 is not the profit from that sale.', 'That would leave 150 in the deposit and 100 in the fund. The shares would still be unequal.', 'That would leave 200 in the deposit and 50 in the fund. Moving 25 is enough to make them equal.'] }
  };
  function choices(items) { return '<div class="sqm-options">' + items.map((text, i) => '<button type="button" class="sqm-option" data-portfolio-answer="' + i + '" aria-pressed="' + (session.answers[session.step] === i) + '"><span class="sqm-option-letter" aria-hidden="true">' + String.fromCharCode(65 + i) + '</span><span>' + text + '</span></button>').join('') + '</div>'; }
  function planEditor() {
    const labels = ['Purchase in one week', 'Goal in six months', 'Long-term part'];
    return para('Allocate all 200 across the three tasks: 60, 80 and 60. Choose an amount and a home for each part, then check your plan. Several plans can fit.') + ledger([['Available money', 'Use at any time'], ['Teaching deposit', '6 months; interest paid at maturity'], ['Equity fund', 'Value changes; a loss is possible'], ['Scenario condition', 'The bank meets the deposit’s terms']]) +
      '<div class="sqm-ledger" role="group" aria-label="Editable allocation plan">' + session.plan.map((row, i) => '<div class="sqm-ledger-row" style="flex-wrap:wrap;gap:12px"><label for="sq5-amount-' + i + '">' + labels[i] + ' · ' + [60, 80, 60][i] + '</label><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><input id="sq5-amount-' + i + '" data-portfolio-amount="' + i + '" type="number" min="0" max="200" step="1" inputmode="decimal" aria-label="Amount for ' + labels[i].toLowerCase() + '" value="' + row.amount + '" style="width:82px;padding:10px;border:1px solid var(--sqb-line);border-radius:8px;background:var(--sqb-paper);color:var(--sqb-ink);font:inherit;font-size:16px"><select data-portfolio-destination="' + i + '" aria-label="Destination for ' + labels[i].toLowerCase() + '" style="max-width:100%;padding:10px;border:1px solid var(--sqb-line);border-radius:8px;background:var(--sqb-paper);color:var(--sqb-ink);font:inherit;font-size:16px">' + [['', 'Choose a destination'], ['cash', 'Available money'], ['deposit', '6-month deposit'], ['fund', 'Equity fund']].map(([value, name]) => '<option value="' + value + '"' + (row.destination === value ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></div></div>').join('') + '</div>' +
      para('<label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-portfolio-risk' + (session.risk ? ' checked' : '') + '> <span>If I choose the fund for the long-term part, I understand its value can fall and a long holding period does not guarantee recovery.</span></label>') + '<button type="button" class="sqm-option" data-portfolio-check>Check my plan</button>' + para('<span id="sq5-plan-total">Allocated: ' + session.plan.reduce((sum, row) => sum + (Number(row.amount) || 0), 0) + ' / 200</span>');
  }
  function originalContent() {
    const lesson = ref.index, step = session.step, quiz = quizzes[lesson + ':' + step];
    if (step === 5) {
      let html = list(summaries[lesson]);
      if (lesson === 0) html += para('In our four-company example, 100 became 90: 15 in A and 75 in the other three companies. Concentrating all 100 in A would have left 60. Diversification reduced this loss; several assets can still fall together.');
      if (lesson === 1) html += para('For the 200 example: keep the nearest 60 available; the next 80 can stay available or go into the six-month deposit. The long-term 60 can remain available, use the deposit, or go into the fund with an understanding of possible losses. You do not need to use every tool.');
      if (lesson === 2) html += para('In the separate 50/50 example, 100 in the deposit and 150 in the fund became 125 each by moving 25. Alternatively, adding 50 of the character’s own new money to the deposit produced 150 each and a total of 300. That new 50 was a contribution, not investment income.') + '<div class="sqm-unlock"><i data-lucide="lock-keyhole-open" aria-hidden="true"></i><div><strong>Funds & portfolio overview</strong><span>' + (review ? 'Unlocked. See all your tools together and connect each part of your money to a goal.' : 'Complete this lesson to see all your tools together and connect each part of your money to a goal.') + '</span></div></div>';
      return { title: lesson === 2 ? 'Keep the plan relevant.' : 'Take this with you.', html };
    }
    if (quiz) return { title: quiz.title, html: para(quiz.lead) + ledger(quiz.rows) + choices(quiz.answers) };
    if (lesson === 0) {
      if (step === 0) return { title: 'One company or a whole set?', html: para('You have 100 for a long-term teaching investment. You can buy shares in one company or spread the money across several.') + para('Let’s see how the same poor result for one company affects the two choices.') + ledger([['Starting amount in each example', '100'], ['Purpose', 'Long-term teaching investment']]) };
      if (step === 1) return { title: 'What is an investment fund?', html: para('An <strong>investment fund</strong> pools participants’ money and invests in assets according to a set of rules. Buying a unit gives you a share in the results of that collection.') + para('A fund can hold shares, bonds or other assets. Check its card before choosing:') + list(['What it invests in.', 'Which assets have the largest shares.', 'Its main risks.', 'Its expenses.']) + para('Fund expenses reduce participants’ results. They are zero in our teaching calculations.') };
      return { title: 'What helped, and what it cannot promise.', html: para('In this scenario, spreading the money reduced the loss from 40 to 10. This is <strong>diversification</strong>: distributing investments across different assets.') + para('Several companies can fall in value at the same time. Diversification does not guarantee that your money is safe.') + para('Four companies make this calculation easy to follow. Their differences, their shares of the total and the risks they have in common also matter.') };
    }
    if (lesson === 1) {
      if (step === 0) return { title: 'Three tasks for one amount.', html: para('Your game wallet holds 200. Different parts of this money have different jobs.') + ledger([['Purchase in one week', '60'], ['Goal in six game months', '80'], ['Not needed for now', '60'], ['Total', '200', 'sqm-row-total']]) + para('The last 60 can be considered for a long-term investment with a risk of losing value. We will make a plan for each part.') };
      if (step === 1) return { title: 'Start with the task, then the tool.', html: para('In SaveQuest, your portfolio shows money in your wallet and across the game’s financial tools. Consider each goal’s date and your ability to bear losses. <strong>No single allocation suits everyone.</strong>') + ledger([['Wallet / savings jar', 'Will the required amount be available for the purchase?'], ['Deposit', 'Term, payments, top-ups and early closure'], ['Bond', 'Issuer, payments, maturity and selling conditions'], ['Share', 'Company business and possible price falls'], ['Fund', 'Holdings, shared risks and expenses']]) };
      if (step === 3) return { title: 'Build your whole plan.', html: planEditor() };
      return { title: 'Can I wait before buying a fund?', html: para('Yes. You can keep the long-term part available and continue learning. You can also keep the 80 for the six-month goal in your savings jar. That preserves the needed amount in this task, but earns no interest.') + para('When keeping money, remember that prices change: the goal itself may become more expensive over time.') + para('You do not need to use every unlocked tool. We check whether your plan fits the goals and whether you understand its consequences.') };
    }
    if (step === 0) return { title: 'No purchases. A different allocation.', html: para('In a <strong>separate example</strong>, a character chose 50% deposit and 50% equity fund. This is the character’s plan for this task, not a rule for everyone.') + ledger([['Deposit: starting → now', '100 → 100'], ['Equity fund: starting → now', '100 → 150'], ['Total: starting → now', '200 → 250', 'sqm-row-total']]) + para('There was no interest, no payment and no contribution during this period. Only the fund’s value changed.') };
    if (step === 2) return { title: 'Does anything need to change?', html: para('It is time for a planned review. First, the character checks:') + list(['Has the goal changed?', 'Is the date now closer?', 'Does the previous level of risk still fit?', 'Are there new circumstances?']) + para('In this scenario, everything remains the same. The character chooses to return to the original 50/50 plan.') + para('Returning to chosen shares is called <strong>rebalancing</strong>. If goals or circumstances change, the allocation itself may need to change.') };
    return { title: 'Another route: a new contribution.', html: para('Consider a separate alternative to selling. The character has 50 of their <strong>own new money</strong> and adds all of it to the deposit.') + ledger([['Deposit: before → after', '100 → 150'], ['Equity fund: before → after', '150 → 150'], ['Total: before → after', '250 → 300', 'sqm-row-total']]) + para('The shares are 50/50 again, without selling the fund. The total grew because of the new contribution. These 50 are <strong>not investment income</strong>.') + para('New contributions can help restore chosen shares. The way you review an allocation also depends on each tool’s conditions and transaction expenses.') };
  }
  function content(){
    const page=originalContent(),li=ref.index,s=session.step;
    if(s===5){
      if(li===0)return {title:'Different holdings can still share a risk.',html:ledger([['All 100 in A after its fall','60'],['Four equal parts after the same fall','90']])+para('Spreading the money reduced this loss. Check the actual businesses, weights, shared risks and fund expenses; four similar companies are not four independent risks.')};
      if(li===1){const result=session.plan?SaveQuestPortfolioModel.validateAllocation(session.plan,session.risk):null;return {title:'Each amount has a job.',html:ledger([['Needed in one week','60 available'],['Needed in six months','80 available or in the matching deposit'],['Long-term part','60; cash, deposit or fund can fit']])+para(result&&result.valid?result.message:'A fund is optional. Keeping the long-term part available or in the deposit is also valid.')+para('Keep money for the date you need it. Prices can change, so the goal itself may later need more money.')};}
      return {title:'Separate a contribution from a return.',html:ledger([['After the fund grew','100 deposit + 150 fund = 250'],['Move 25 from fund to deposit','125 + 125 = 250'],['Or add 50 of your own money','150 + 150 = 300']])+para('Moving money does not create investment income. Adding 50 is a contribution. Review goals, timing and risk before deciding to change an allocation.')+(!review?para('Next: use your city money to explore funds.'): '')};
    }
    if(s===0&&li===0)page.html+=para('A fund pools investors’ money and holds assets under stated rules. A unit gives you a share in that collection’s results. Check its holdings, largest positions, risks and expenses; expenses reduce returns.');
    if(s===0&&li===1)page.html+=para('Choose a tool for each date and the loss you can bear. Cash stays available; deposits and bonds have payment terms; shares and funds can fall. No single allocation suits everyone.');
    if(li===2&&s===3)page.html=para('First check whether the goal, date and risk still fit. Here they are unchanged, so the character returns to the chosen 50/50 shares. This is rebalancing, not a rule to follow after every news item.')+page.html;
    return page;
  }
  function restoreSession(){
    if(review)return;
    const checked=SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>index===q.correct);
    if(ref.index===1&&checked[3]){const result=SaveQuestPortfolioModel.validateAllocation(session.plan,session.risk);session.ready[3]=result.valid;session.feedback[3]=result.message;}
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue() { return review || (!quizzes[ref.index + ':' + session.step] && !(ref.index === 1 && session.step === 3)) || !!session.ready[session.step]; }
  function feedback(text, good) { const el = $('sq5-feedback'); el.textContent = text; el.dataset.tone = good ? 'good' : 'retry'; SaveQuestCourseRuntime.fields(body,'sq5-feedback',!!text&&!good); }
  function render(resetScroll = true,persist=true) {
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const current = content();
    $('sq5-title').textContent = current.title;
    $('sq5-meta').textContent = 'Build a Portfolio · Lesson ' + (ref.index + 1);
    $('sq5-step').textContent = review ? 'COMPLETED · TAKEAWAY' : SaveQuestCourseRuntime.position(ref,session.step) + ' / ' + SaveQuestCourseRuntime.route(ref).length;
    $('sq5-progress').style.width = (SaveQuestCourseRuntime.position(ref,session.step) / SaveQuestCourseRuntime.route(ref).length * 100) + '%';
    const art = $('sq5-art');
    art.hidden=review||session.step!==0;
    art.innerHTML = !art.hidden && typeof renderPortfolioLessonArt === 'function' ? renderPortfolioLessonArt(ref.index, review ? 'completed' : 'current') : '';
    art.classList.toggle('sqm-art-compact', session.step !== 0);
    body.innerHTML = (!review&&session.step!==5?'<p class="sqm-scenario">Practice scenario</p>':'')+current.html+(session.step===0?terms():'');
    feedback(review ? '' : session.feedback[session.step] || '', !review && !!session.ready[session.step]);
    back.hidden = review || session.step === 0;
    next.disabled = !canContinue();
    next.textContent = review ? 'Back to the building' : session.step === 5 ? (ref.index === 2 ? 'Explore funds' : 'Complete lesson') : 'Continue';
    if(!review&&persist)sessions.save(key(ref),session);
    if (globalThis.lucide) globalThis.lucide.createIcons({ attrs: { width: 18, height: 18 } });
    SaveQuestCourseRuntime.present(root,dialog,'sq5',session,review,resetScroll);
  }
  body.addEventListener('click', event => {
    if (review || !session) return;
    if (event.target.closest('[data-portfolio-check]') && ref.index === 1 && session.step === 3) {
      const result = SaveQuestPortfolioModel.validateAllocation(session.plan, session.risk);
      session.ready[3] = result.valid; session.feedback[3] = result.message;
      feedback(result.message, result.valid); next.disabled = !canContinue(); sessions.save(key(ref),session); return;
    }
    const button = event.target.closest('[data-portfolio-answer]');
    if (!button) return;
    const quiz = quizzes[ref.index + ':' + session.step], index = Number(button.dataset.portfolioAnswer);
    if (!quiz || !Number.isInteger(index) || !quiz.answers[index]) return;
    session.answers[session.step] = index; session.ready[session.step] = index === quiz.correct; session.feedback[session.step] = quiz.feedback[index]; render(false);
  });
  function editPlan(event) {
    if (review || !session || ref.index !== 1 || session.step !== 3) return;
    const el = event.target;
    if (el.matches('[data-portfolio-amount]')) session.plan[Number(el.dataset.portfolioAmount)].amount = el.value;
    else if (el.matches('[data-portfolio-destination]')) session.plan[Number(el.dataset.portfolioDestination)].destination = el.value;
    else if (el.matches('[data-portfolio-risk]')) session.risk = el.checked;
    else return;
    session.ready[3] = false; session.feedback[3] = ''; feedback('', false); next.disabled = true;
    const total = $('sq5-plan-total'); if (total) total.textContent = 'Allocated: ' + session.plan.reduce((sum, row) => sum + (Number(row.amount) || 0), 0) + ' / 200';
    sessions.save(key(ref),session);
  }
  body.addEventListener('input', editPlan); body.addEventListener('change', editPlan);
  back.addEventListener('click', () => { if (!review && session && session.step > 0) { session.step=SaveQuestCourseRuntime.move(ref,session.step,-1); render(); } });
  next.addEventListener('click', () => {
    if (review) { dialog.close(); return; }
    if (!session || session.completed || session.completing || !canContinue()) return;
    if (session.step < 5) { session.step=SaveQuestCourseRuntime.move(ref,session.step,1); render(); return; }
    const completedSession = session, completedRef = { ...ref }; completedSession.completing = true;
    if (!options.onComplete(completedRef)) { completedSession.completing = false; return; }
    completedSession.completed = true; completedKeys.add(key(completedRef)); sessions.delete(key(completedRef)); dialog.close();
    if (completedRef.index === 2 && options.onOpenTool) options.onOpenTool();
  });
  $('sq5-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (options.onClose) options.onClose(); });
  return {
    getResumeStep(value) { const saved = sessions.get(key(value)); return saved ? SaveQuestCourseRuntime.position(value,saved.step) : null; },
    getRoute(value){return SaveQuestCourseRuntime.route(value);},
    open(value, completed) {
      ref = { ...value }; review = completed === undefined ? completedKeys.has(key(value)) : !!completed;
      if (review) session = { step: 5, answers: {}, ready: {}, feedback: {} };
      else { session = sessions.get(key(ref)); if (!session) { session = { step: 0, answers: {}, ready: {}, feedback: {}, plan: [60, 80, 60].map(amount => ({ amount, destination: '' })), risk: false, completing: false }; sessions.set(key(ref), session); } }
      restoreSession();render(true,false); if (!dialog.open) dialog.showModal();
    },
    close() { dialog.close(); }
  };
}
