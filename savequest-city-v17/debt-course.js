/* Module 3. All companies, prices and offers are fictional teaching examples. */
const SaveQuestDebtModel = Object.freeze({
  purchaseTotal(payments) { return payments.reduce((sum, value) => sum + value, 0); },
  overpayment(price, payments) { return this.purchaseTotal(payments) - price; },
  monthlyRemainder(income, expenses, payment) { return income - expenses - payment; },
  bondIncome(price, principal, coupons, sale = 0) { return principal + coupons + sale - price; }
});

function createDebtCourse(root, options = {}) {
  const $ = id => root.querySelector('#' + id);
  const dialog = $('sq3-dialog'), body = $('sq3-body'), next = $('sq3-next'), back = $('sq3-back');
  const sessions = createSaveQuestCourseCache(options.sessionStore,'debt'), completedKeys = new Set();
  let ref = null, session = null, review = false;
  const sessionKey = value => String(value.key == null ? value.index : value.key);
  const para = text => '<p class="sqm-copy">' + text + '</p>';
  const ledger = rows => '<div class="sqm-ledger">' + rows.map(([label, value, cls = '']) => '<div class="sqm-ledger-row ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') + '</div>';
  const takeaways = items => '<ul class="sqm-takeaways">' + items.map(text => '<li>' + text + '</li>').join('') + '</ul>';
  const notice = () => para('All companies, offers and amounts are fictional teaching examples. These examples have no taxes or fees.');
  const purchaseTerms = [['Pay-now price', '100'], ['Payment in 1 month', '55'], ['Payment in 2 months', '55'], ['Other payments', 'None']];
  const bondTerms = [['Issuer', 'Route, the delivery company'], ['Purchase price', '100'], ['Face value', '100, to be returned at maturity'], ['Coupon', '8, one interest payment for the year'], ['Coupon payment date', 'Once, at the end of the year'], ['Maturity', 'In 1 year']];
  const summaries = [
    ['Add up every payment you must make.', 'Compare the total with the pay-now price.', 'Include the payments in each future month’s budget.', 'Check what remains after expenses and payments.'],
    ['Issuer: who must make the payments?', 'Purchase price: how much do you pay?', 'Coupon: which interest payments are promised?', 'Face value and maturity: how much must be returned, and when?'],
    ['Can the issuer meet its payment obligations?', 'What sale price could you get if you need your money before maturity?']
  ];
  const quizzes = {
    '0:2': {
      title: 'Find the full cost.',
      lead: 'The purchase costs 100 when paid for now. This offer requires two payments of 55. How much will you pay in total, and how much extra is that?',
      rows: purchaseTerms,
      answers: ['Total 100; extra cost 0.', 'Total 110; extra cost 10.', 'Total 110; extra cost 55.'], correct: 1,
      feedback: [
        '100 is the pay-now price. Under this offer, the two payments add up to 55 + 55 = 110.',
        '55 + 55 = 110 in total. 110 − 100 = 10 extra over the whole term. That 10 is an amount, not an annual percentage rate.',
        '55 is one payment. The extra cost is the difference between all payments and the original price: 110 − 100 = 10.'
      ], note: 'Here, 10 is the extra cost over the entire term. It is not an annual percentage rate.'
    },
    '0:3': {
      title: 'Check the future budget.',
      lead: 'In each of the next two months, you expect 100 and need 60 for essential expenses. The purchase payment is 55 each month. What remains in each month?',
      rows: [['Expected monthly income', '+100'], ['Essential monthly expenses', '−60'], ['Monthly purchase payment', '−55'], ['Number of months', '2'], ['Other offer payments', 'None'], ['Monthly remainder', '?', 'sqm-row-total']],
      answers: ['45', '15', '−15'], correct: 2,
      feedback: [
        '45 is what remains after the purchase payment alone. You must also subtract 60 for essential expenses.',
        'Expenses and the payment total 115. That is 15 more than the expected income, so the remainder is negative.',
        '100 − 60 − 55 = −15. You are short by 15 in each month. This offer does not fit the given budget.'
      ]
    },
    '0:4': {
      title: 'Which change suits you?',
      lead: 'The original offer does not fit your plan. Both of these alternatives are reasonable. Choose the one you prefer.',
      rows: [['Expected income each month', '100'], ['Essential expenses each month', '60'], ['Original purchase / payments', '100 / 55 in each of 2 months']],
      answers: ['Wait and save for the purchase.', 'Consider a cheaper purchase.'], accept: [0, 1],
      feedback: [
        'Waiting works with this plan: 100 − 60 = 40 can be saved each month. After two months you have 80, then add the remaining 20 in month three. Choosing the cheaper purchase is also reasonable.',
        'The cheaper offer costs 70, with two payments of 35 and no other payments. Each month: 100 − 60 − 35 = 5. It fits this budget, but leaves only 5 for any expenses beyond the planned 60. Waiting and saving is also reasonable.'
      ]
    },
    '1:3': {
      title: 'Separate returned money from income.',
      lead: 'You bought the bond for 100. At the end of the year, the company paid 100 of face value and a coupon of 8. How much did you receive in total, and how much did you earn?',
      rows: bondTerms,
      answers: ['Total received 108; income 8.', 'Total received 108; income 108.', 'Total received 100; income 8.'], correct: 0,
      feedback: [
        '100 + 8 = 108 received in total. Subtract the 100 spent on the bond: 108 − 100 = 8 of income.',
        '100 of the payment returns the money you invested. The income above your purchase cost is 8, not 108.',
        'The company paid both the face value and the coupon. Together they are 100 + 8 = 108.'
      ]
    },
    '1:4': {
      title: 'Who is responsible for payment?',
      lead: 'You bought a Route bond through a banking app. Who is the borrower responsible for the bond’s obligations?',
      rows: [['Issuer', 'Route, the delivery company'], ['Where you bought it', 'A banking app'], ['Purchase price / face value', '100 / 100'], ['Coupon / maturity', '8 at the end of year 1 / 1 year']],
      answers: ['The bank whose app processed the purchase.', 'Route, the company that issued the bond.'], correct: 1,
      feedback: [
        'Find the issuer in the card: Route. It promised to pay the coupon and return the face value. The bank is an intermediary in this purchase.',
        'Route is the issuer and owes the bond payments. Here, the bank is an intermediary. Buying a company bond through a bank does not turn it into a bank deposit.'
      ]
    },
    '2:1': {
      title: 'Does a higher coupon guarantee more money?',
      lead: 'These fictional one-year bonds both cost 100 and have a face value of 100. Can you be sure Sprint will pay you more just because its promised coupon is higher?',
      compare: true,
      answers: ['Yes: 16 is more than 8.', 'No: the company may fail to make the promised payments.', 'No: a high coupon always means fraud.'], correct: 1,
      feedback: [
        'The promised payment is larger. But the money you actually receive also depends on whether the company meets its obligations.',
        'A higher coupon may compensate for greater default risk. Sprint shows signs of financial difficulty; a larger promised payment does not remove them. Route’s lack of past delays does not guarantee its future payments, either.',
        'The coupon alone does not establish fraud. Study the issuer and the terms. A larger coupon can reflect greater risk.'
      ], note: 'Route’s lack of past payment delays does not guarantee future payments.'
    },
    '2:3': {
      title: 'What happens if you sell now?',
      lead: 'You bought a bond for 100 but need the money before maturity. You can sell it now for 92. No coupons have been paid before the sale. 92 is the entire sale amount; there are no additional payments. What is the result?',
      rows: [['Purchase cost', '100'], ['Sale proceeds now', '92'], ['Coupons received before sale', '0'], ['Additional payments', 'None']],
      answers: ['A loss of 8.', 'No gain or loss: the face value is 100.', 'A profit of 8: that coupon is on the card.'], correct: 0,
      feedback: [
        '92 received − 100 spent = −8, a loss of 8. You sold the bond and no longer own it, so its future payments are not part of your result.',
        '100 is the face value due at maturity. What happened here was a sale for 92, after paying 100 to buy.',
        'No coupon has been paid. You cannot add a promised future coupon to money already received. The actual result is 92 − 100 = −8.'
      ]
    }
  };
  function choices(items) {
    return '<div class="sqm-options">' + items.map((text, index) => '<button type="button" class="sqm-option" data-debt-answer="' + index + '" aria-pressed="' + (session.answers[session.step] === index) + '"><span class="sqm-option-letter" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span><span>' + text + '</span></button>').join('') + '</div>';
  }
  function riskComparison() {
    return ledger([['Both bonds: price / face value', '100 / 100'], ['Both bonds: term', '1 year'], ['Route: promised coupon', '8'], ['Route: financial information', 'Regular revenue; no past debt payment delays'], ['Sprint: promised coupon', '16'], ['Sprint: financial information', 'Unstable revenue; late payments on other debts']]);
  }
  function originalContent() {
    const lesson = ref.index, step = session.step, quiz = quizzes[lesson + ':' + step];
    if (step === 5) {
      let html = takeaways(summaries[lesson]);
      if (lesson === 0) html += para('Even an offer with no extra cost creates an obligation to pay on schedule.');
      if (lesson === 1) html += para('The terms describe the issuer’s obligations. Assessing whether it can meet them is a separate task.');
      if (lesson === 2) html += para('A large promised coupon does not guarantee a large income received.') + '<div class="sqm-unlock"><i data-lucide="lock-keyhole-open" aria-hidden="true"></i><div><strong>' + (review ? 'Bonds unlocked' : 'Unlock virtual bonds') + '</strong><span>Explore city companies: who borrows, what payments they promise, and what risks a bond buyer takes.</span></div></div>';
      return { title: lesson === 2 ? 'Look at both sides of the risk.' : 'Take this with you.', html };
    }
    if (quiz) {
      let html = para(quiz.lead) + (quiz.rows ? ledger(quiz.rows) : '') + (quiz.compare ? riskComparison() : '');
      if (lesson === 0 && step === 4) html += '<div class="sqm-ledger">' +
        '<div class="sqm-ledger-row"><span>Wait and save</span><strong>40 a month; 80 after 2 months; add 20 in month 3</strong></div>' +
        '<div class="sqm-ledger-row"><span>Cheaper purchase</span><strong>Price 70; two payments of 35; no other payments</strong></div>' +
        '<div class="sqm-ledger-row"><span>Cheaper offer: each month</span><strong>100 − 60 − 35 = 5 left</strong></div></div>';
      html += choices(quiz.answers) + (quiz.note ? para(quiz.note) : '');
      return { title: quiz.title, html };
    }
    if (lesson === 0) {
      if (step === 0) return { title: 'Buy today. Pay later.', html: para('A purchase you need costs 100. You can get it now and pay 55 in one month and another 55 in two months. The offer has no other payments.') + ledger(purchaseTerms) + para('Let’s find the full cost and check whether each payment fits your future budget.') + notice() };
      return { title: 'A purchase uses part of your future budget.', html: para('Borrowing lets you buy earlier, while taking on an obligation to repay on a schedule.') + para('You have not received future income yet, but some of it will already be needed for payments. Even if an offer charges no interest, its payments still belong in your budget.') + takeaways(['How much do I receive now?', 'How much will I repay in total?', 'When must I pay?']) };
    }
    if (lesson === 1) {
      if (step === 0) return { title: 'A city company needs money.', html: para('Route, a delivery company in the city, wants to buy delivery bikes. It issues new bonds to raise money.') + para('Now you can stand on the other side of a debt: the company borrows and you provide the money.') + notice() };
      if (step === 1) return { title: 'What is a bond?', html: para('A <strong>bond</strong> is a security that represents a debt obligation. By buying it, you become a creditor of the party that issued it.') + para('Companies and governments can issue bonds. That party is called the <strong>issuer</strong>. In this example, the issuer is Route, the delivery company.') };
      return { title: 'Read Route’s bond card.', html: ledger(bondTerms) + para('A <strong>coupon</strong> is an interest payment on a bond. <strong>Maturity</strong> is when the debt amount specified in the terms must be returned.') + para('In this example, the whole face value is returned at the end of the year. Other bonds can have different payment schedules.') + para('If Route meets its obligations, it will pay 100 of face value and a coupon of 8 after one year.') };
    }
    if (step === 0) return { title: 'An obligation is a promise to pay.', html: para('The company expected revenue but lost some orders. It now has too little money for its next payment.') + para('<strong>Default risk</strong> is the risk that the issuer will not meet its obligations, such as failing to pay a coupon or return debt on time.') + para('This can mean delayed payments or losing some or all of the money invested.') + notice() };
    if (step === 2) return { title: 'Can you get your money back early?', html: para('Before maturity, you can try to sell the bond to another buyer. The buyer then pays the agreed sale price.') + para('That price can be higher or lower than what you paid. The face value does not guarantee an early sale price.') + para('Finding a buyer may take time. That matters if you need the money by a particular date.') };
    return { title: 'A falling price is not always a default.', html: para('Imagine similar bonds with the same term and risk now offer a higher coupon. Buyers may ask for a discount on older bonds with a lower coupon.') + para('The market price can fall while the issuer continues to meet its obligations. A price change and a missed payment are different events. Even government bonds can lose value if sold before maturity.') + ledger([['Payments', 'Is the issuer following the terms?'], ['Sale price', 'What will buyers pay now?']]) };
  }
  function content(){
    const page=originalContent(),li=ref.index,s=session.step;
    if(s===5){
      const chosen=li===0?session.answers[4]:undefined;
      const html=li===0?ledger([['Original offer','55 + 55 = 110; extra cost 10'],['Each future month','100 − 60 − 55 = −15']])+para(chosen===1?'Your cheaper offer leaves 100 − 60 − 35 = 5 each month. Keep room for costs outside the planned 60.':chosen===0?'You chose to wait: save 40 a month, then add the last 20 in month three.': 'Waiting or choosing the cheaper offer can both fit this task.') : li===1?ledger([['Paid for the bond','100'],['Principal and coupon received','100 + 8 = 108'],['Income','8']])+para('Route owes the payments. Buying through a bank does not make its bond a deposit.') : ledger([['Early sale','92 − 100 = −8'],['Promised coupon','Not money received']])+para('Check both the issuer’s ability to pay and the price available before maturity. A price fall does not always mean default.');
      return {title:li===0?'Payments must fit the future budget.':li===1?'Returned principal is not income.':'A promise and a selling price are different risks.',html:html+(li===2&&!review?para('Next: use your city money to explore bonds.'): '')};
    }
    if(s===0&&li===0)page.html+=para('Borrowing commits part of future income to payments, even when an offer charges no interest. Check the full amount, each payment date and what remains after essentials.');
    if(s===0&&li===1)page.html+=para('A bond records a debt. You lend to the issuer — here, Route. Companies and governments can issue bonds; the issuer owes the payments in its terms.');
    if(li===2&&s===3)page.html=para('Before maturity you may sell to another buyer, if one is available. The agreed price can be below your purchase cost; face value does not guarantee an early sale price.')+page.html;
    return page;
  }
  function restoreSession(){
    if(review)return;
    SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>q.accept?q.accept.includes(index):index===q.correct);
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue() { return review || !quizzes[ref.index + ':' + session.step] || !!session.ready[session.step]; }
  function feedback(text, good) {
    const el = $('sq3-feedback'); el.textContent = text; el.dataset.tone = good ? 'good' : 'retry'; SaveQuestCourseRuntime.fields(body,'sq3-feedback',!!text&&!good);
  }
  function render(resetScroll = true,persist=true) {
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const current = content();
    $('sq3-title').textContent = current.title;
    $('sq3-meta').textContent = 'Borrow & Lend · Lesson ' + (ref.index + 1);
    $('sq3-step').textContent = review ? 'COMPLETED · TAKEAWAY' : SaveQuestCourseRuntime.position(ref,session.step) + ' / ' + SaveQuestCourseRuntime.route(ref).length;
    $('sq3-progress').style.width = (SaveQuestCourseRuntime.position(ref,session.step) / SaveQuestCourseRuntime.route(ref).length * 100) + '%';
    const art = $('sq3-art');
    art.hidden=review||session.step!==0;
    art.innerHTML = !art.hidden && typeof renderDebtLessonArt === 'function' ? renderDebtLessonArt(ref.index, review ? 'completed' : 'current') : '';
    art.classList.toggle('sqm-art-compact', session.step !== 0);
    body.innerHTML = (!review&&session.step!==5?'<p class="sqm-scenario">Practice scenario</p>':'')+current.html;
    feedback(review ? '' : session.feedback[session.step] || '', !review && !!session.ready[session.step]);
    back.hidden = review || session.step === 0;
    next.disabled = !canContinue();
    next.textContent = review ? 'Back to the building' : session.step === 5 ? (ref.index === 2 ? 'Explore city bonds' : ref.index === 0 ? 'Complete lesson' : 'Complete lesson') : session.step === 0 ? (ref.index === 0 ? 'Examine the offer' : ref.index === 1 ? 'Explore the bond' : 'Compare promises and risk') : 'Continue';
    if(!review&&persist)sessions.save(sessionKey(ref),session);
    if (globalThis.lucide) globalThis.lucide.createIcons({ attrs: { width: 18, height: 18 } });
    SaveQuestCourseRuntime.present(root,dialog,'sq3',session,review,resetScroll);
  }
  body.addEventListener('click', event => {
    const button = event.target.closest('[data-debt-answer]');
    if (!button || review || !session) return;
    const quiz = quizzes[ref.index + ':' + session.step], index = Number(button.dataset.debtAnswer);
    if (!quiz || !Number.isInteger(index) || !quiz.answers[index]) return;
    session.answers[session.step] = index;
    session.ready[session.step] = quiz.accept ? quiz.accept.includes(index) : index === quiz.correct;
    session.feedback[session.step] = quiz.feedback[index]; render(false);
  });
  back.addEventListener('click', () => { if (!review && session && session.step > 0) { session.step=SaveQuestCourseRuntime.move(ref,session.step,-1); render(); } });
  next.addEventListener('click', () => {
    if (review) { dialog.close(); return; }
    if (!session || session.completed || session.completing || !canContinue()) return;
    if (session.step < 5) { session.step=SaveQuestCourseRuntime.move(ref,session.step,1); render(); return; }
    const completedSession = session, completedRef = { ...ref };
    completedSession.completing = true;
    const completed = options.onComplete ? options.onComplete(completedRef) : false;
    if (!completed) { completedSession.completing = false; return; }
    completedSession.completed = true; completedKeys.add(sessionKey(completedRef)); sessions.delete(sessionKey(completedRef));
    dialog.close();
    if (completedRef.index === 2 && options.onOpenTool) options.onOpenTool();
  });
  $('sq3-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (options.onClose) options.onClose(); });
  return {
    getResumeStep(value) { const saved = sessions.get(sessionKey(value)); return saved ? SaveQuestCourseRuntime.position(value,saved.step) : null; },
    getRoute(value){return SaveQuestCourseRuntime.route(value);},
    open(value, completed) {
      if (!value || value.id !== 'debt' || !Number.isInteger(value.index) || value.index < 0 || value.index > 2) return;
      ref = { ...value }; review = completed === undefined ? completedKeys.has(sessionKey(ref)) : !!completed;
      if (review) session = { step: 5, answers: {}, ready: {}, feedback: {} };
      else {
        session = sessions.get(sessionKey(ref));
        if (!session) { session = { step: 0, answers: {}, ready: {}, feedback: {}, completing: false }; sessions.set(sessionKey(ref), session); }
      }
      restoreSession();render(true,false); if (!dialog.open) dialog.showModal();
    },
    close() { dialog.close(); }
  };
}
