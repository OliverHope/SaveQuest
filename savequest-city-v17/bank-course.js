/* Module 2: all offers and balances are fictional teaching examples. */
const SaveQuestBankModel = Object.freeze({
  simpleTotal(principal, annualRate, months) {
    return Math.round((principal + principal * annualRate / 100 * months / 12) * 100) / 100;
  },
  compoundTotal(principal, annualRate, years) {
    return Math.round(principal * Math.pow(1 + annualRate / 100, years) * 100) / 100;
  },
  buyingPower(money, basketPrice) { return money / basketPrice; },
  shortage(money, basketPrice) { return Math.max(0, basketPrice - money); },
  suitableOffer(offer) { return offer === 'short'; }
});

function createBankCourse(root, options = {}) {
  const $ = id => root.querySelector('#' + id);
  const dialog = $('sqk-dialog'), body = $('sqk-body'), next = $('sqk-next'), back = $('sqk-back');
  const sessions = createSaveQuestCourseCache(options.sessionStore,'bank');
  let ref = null, session = null, review = false;
  const sessionKey = value => String(value.key == null ? value.index : value.key);
  const para = text => '<p class="sqm-copy">' + text + '</p>';
  const ledger = rows => '<div class="sqm-ledger">' + rows.map(([label, value, cls = '']) => '<div class="sqm-ledger-row ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') + '</div>';
  const takeaways = items => '<ul class="sqm-takeaways">' + items.map(text => '<li>' + text + '</li>').join('') + '</ul>';
  const terms = [
    ['Deposit amount', '100'],
    ['Term', '6 months'],
    ['Rate', '10% per year, fixed'],
    ['Interest payment', 'At the end of the term'],
    ['Capitalization', 'None'],
    ['Top-ups and partial withdrawals', 'Not available'],
    ['Early closure', 'Your 100 is returned; no interest is paid']
  ];
  const summaries = [
    ['When will you need the money?', 'When and how is interest paid?', 'Can you add money or withdraw part of it?', 'What happens if you close the deposit early?'],
    ['How much are you depositing?', 'How much will you receive by your own date?', 'What conditions apply to the stated rate?', 'How much will you receive if you close early?'],
    ['Look at how much money was added.', 'Also look at what that money can buy.', 'Capitalization adds interest to the amount used for the next interest calculation.', 'Changes in prices affect the buying power of your savings.']
  ];
  const quizzes = {
    '0:3': {
      title: 'How much can you set aside?',
      lead: 'You have 140 in your wallet. You need 40 for the coming week. The rest is for a purchase in six months. What is the maximum you can deposit while keeping 40 available?',
      rows: [['Wallet', '140'], ['Needed this week', '40'], ['Purchase date', 'In 6 months']],
      answers: ['40', '100', '140'], correct: 1,
      feedback: [
        'You could deposit 40, but the question asks for the maximum. After keeping the 40 you need, another 100 remains.',
        '140 − 40 = 100. In this example, near-term expenses are covered separately and the deposit term matches the purchase date.',
        'That would put this week’s money in the deposit, too. Under this offer, using it would require closing the entire deposit.'
      ]
    },
    '0:4': {
      title: 'What if you need the money early?',
      lead: 'You deposited 100 for six months. After two months, you need the money. This offer returns the amount deposited and pays no interest on early closure. How much will you receive now?',
      rows: [['Amount deposited', '100'], ['Full term / time passed', '6 months / 2 months'], ['At the end of the full term', '105'], ['Early closure rule', 'Principal only; no interest']],
      answers: ['0', '100', '105'], correct: 1,
      feedback: [
        'Early closure cancels the interest in this offer. It does not cancel the return of your original 100.',
        'You receive your original 100. The expected 5 of interest is not paid because the six-month term has not ended.',
        '105 is paid after the full six months. The offer has different terms for early closure.'
      ]
    },
    '1:2': {
      title: 'Calculate the amount at the end.',
      lead: 'How much will you receive after three months, including the amount you deposited?',
      rows: [['Deposit amount', '200'], ['Rate', '12% per year, fixed'], ['Term', '3 months'], ['Capitalization', 'None'], ['Interest payment', 'At the end of the term']],
      answers: ['206', '224', '272'], correct: 0,
      feedback: [
        'A full year would earn 200 × 12% = 24. Three months is one quarter of our teaching year: 24 ÷ 4 = 6. Your total is 200 + 6 = 206.',
        '24 is the interest for a full year. This deposit runs for only three months.',
        'This treats 12% per year as 12% every month. Find one year’s interest first, then account for the three-month term.'
      ]
    },
    '1:3': {
      title: 'Match the deposit to your goal.',
      lead: 'You have 100 and need 102 for a purchase in three months. Both offers have no capitalization. If closed before their term ends, they return only the original amount. Which offer reaches your goal on time?',
      offers: true, answers: ['Short', 'Long'], correct: 0,
      feedback: [
        'Short ends in three months and pays 102, exactly when you need it. Long pays 112 only after a year; closing it after three months returns 100.',
        'Check the payment date. Long’s higher rate does not provide the 102 you need in three months: early closure returns only 100.'
      ]
    },
    '1:4': {
      title: 'How long does the advertised rate last?',
      lead: 'An offer advertises “Up to 12% per year.” Its detailed terms say 12% per year for the first three months, then 4% per year for the rest of the year. Can you expect 12% for the whole year?',
      rows: [['Advertised rate', 'Up to 12% per year'], ['First 3 months', '12% per year'], ['Remaining 9 months', '4% per year']],
      answers: ['Yes, that number appears in the offer.', 'No, the higher rate lasts only for the first three months.'], correct: 1,
      feedback: [
        'Look at what happens after the first three months. A different rate applies for the rest of the year.',
        'Use the full schedule of rates. When the rate changes during specified periods, calculate the interest for each period using its own rate.'
      ]
    },
    '2:1': {
      title: 'What amount earns interest next?',
      lead: 'The first year has ended. Your deposit now holds 110. What amount will be used to calculate the second year’s interest?',
      rows: [['Starting deposit', '100'], ['Rate and term', '10% per year for 2 years'], ['Capitalization', 'Once a year'], ['Top-ups', 'None'], ['After year 1', '100 + 10 = 110']],
      answers: ['100', '110', '120'], correct: 1,
      feedback: [
        '100 was the starting amount. With capitalization, interest already added to the deposit earns interest, too.',
        'The first year’s 10 has joined the deposit. Year 2 earns 110 × 10% = 11, so the final amount is 110 + 11 = 121. With interest paid separately each year, kept and earning no further interest, you would have 120 in total after two years. Annual capitalization produces 121 in this example.',
        'There is not 120 in the deposit yet. At the start of year 2, the balance is 110.'
      ]
    },
    '2:3': {
      title: 'More money. More purchases?',
      lead: 'Compare the same teaching basket of purchases at the start and end of the year. Your money increased by 10. How has the number of these baskets you can buy changed?',
      rows: [['Your money: start → after 1 year', '100 → 110'], ['Same basket: start → after 1 year', '100 → 110']],
      answers: ['I can buy more.', 'I can buy the same amount.', 'I can buy less.'], correct: 1,
      feedback: [
        'Your money increased, but the basket’s price increased in the same proportion. There is not enough for an extra part of the basket.',
        '100 bought one basket before. Now 110 still buys one basket. You earned 10 in money, while your buying power relative to this basket stayed the same.',
        'In this example, your money still covers exactly the same basket as before.'
      ]
    },
    '2:4': {
      title: 'Will the same basket still fit?',
      lead: 'In another example, you had 200 and now have 220. The same basket used to cost 200 and now costs 225. Do you have enough for that basket?',
      rows: [['Your money: start → after 1 year', '200 → 220'], ['Same basket: start → after 1 year', '200 → 225']],
      answers: ['Yes, because I have more money.', 'No, I am short by 5.', 'No, I am short by 25.'], correct: 1,
      feedback: [
        'Compare your new balance with the new price: 220 is less than 225.',
        '225 − 220 = 5. Your money grew by 20, but the basket’s price rose by 25. Buying power relative to this basket decreased.',
        '25 is the full increase in the price. Your money also grew by 20, so the remaining shortfall is 5.'
      ]
    },
    '2:5': {
      answers: ['Short', 'Long'], correct: 0,
      feedback: [
        'Short fits: 100 at 8% per year for three months earns 2 and pays 102 at your purchase date. You have completed the final teaching task.',
        'Long pays 112 only at the end of 12 months. Closing it at your three-month purchase date returns 100, below the 102 you need. Choose the offer that matches your date.'
      ]
    }
  };

  function choices(items) {
    return '<div class="sqm-options">' + items.map((text, index) => '<button type="button" class="sqm-option" data-bank-answer="' + index + '" aria-pressed="' + (session.answers[session.step] === index) + '"><span class="sqm-option-letter" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span><span>' + text + '</span></button>').join('') + '</div>';
  }
  function offers() {
    return '<div class="sqm-ledger" role="group" aria-label="Deposit offer comparison">' +
      '<div class="sqm-ledger-row"><span>Short</span><strong>8% per year · 3 months</strong></div>' +
      '<div class="sqm-ledger-row"><span>Short: interest paid</span><strong>At the end of 3 months</strong></div>' +
      '<div class="sqm-ledger-row"><span>Short: at maturity / after 3 months</span><strong>102 / 102</strong></div>' +
      '<div class="sqm-ledger-row"><span>Long</span><strong>12% per year · 12 months</strong></div>' +
      '<div class="sqm-ledger-row"><span>Long: interest paid</span><strong>At the end of 12 months</strong></div>' +
      '<div class="sqm-ledger-row"><span>Long: at maturity / closed after 3 months</span><strong>112 / 100</strong></div>' +
      '<div class="sqm-ledger-row"><span>Both offers</span><strong>No capitalization; no top-ups</strong></div>' +
      '<div class="sqm-ledger-row"><span>Before the full term ends</span><strong>Principal returned; no interest</strong></div></div>';
  }
  function termExplorer() {
    return '<div class="sqm-ledger">' + terms.map(([label, value], index) => '<details data-bank-term="' + index + '"' + (session.termsOpen[index] ? ' open' : '') + '><summary class="sqm-ledger-row"><span>' + label + '</span><strong>' + (session.termsSeen[index] ? 'Opened' : 'View condition') + '</strong></summary>' + para(value) + '</details>').join('') + '</div>' +
      '<p id="sqk-terms-status" class="sqm-copy" aria-live="polite">Opened ' + session.termsSeen.filter(Boolean).length + ' of 7 conditions.</p>' +
      para('If you wait until the end of the term, this offer pays 105: your original 100 plus 5 of interest. In the next lesson, we will see why a 10% annual rate gives 5 here.');
  }
  function originalContent() {
    const lesson = ref.index, step = session.step, quiz = quizzes[lesson + ':' + step];
    if (step === 5) {
      let html = takeaways(summaries[lesson]);
      if (lesson === 0) html += para('Access to your money and the payment of interest depend on the particular offer. Check its terms before opening a deposit.');
      if (lesson === 2) {
        if (review) {
          html += para('For a purchase costing 102 in three months, Short matches the goal: 100 at 8% per year for three months pays 102. Long runs for 12 months at 12% per year and pays 112 at maturity; closing it after three months returns only 100. Neither offer has capitalization.');
        } else {
          html += para('<strong>Final task.</strong> You have 100 and need 102 in three months. Which offer fits? Both have no capitalization; early closure before maturity returns only the amount deposited.') + offers() + choices(quiz.answers);
        }
        html += '<div class="sqm-unlock"><i data-lucide="lock-keyhole-open" aria-hidden="true"></i><div><strong>Bank deposit</strong><span>' + (review ? 'Unlocked in your city. Review the offer’s terms before placing virtual money.' : 'Complete the final task to unlock your first virtual bank deposit in the city.') + '</span></div></div>';
      }
      return { title: lesson === 2 ? 'Watch the money and what it can buy.' : 'Take this with you.', html };
    }
    if (quiz) return { title: quiz.title, html: para(quiz.lead) + (quiz.rows ? ledger(quiz.rows) : '') + (quiz.offers ? offers() : '') + choices(quiz.answers) };
    if (lesson === 0) {
      if (step === 0) return { title: 'The next step after your savings jar.', html: para('You learned to save toward a goal. Some money will be needed soon; other money can wait a few months.') + para('In the city’s banking district, you can open a deposit. Let’s see how it works.') };
      if (step === 1) return { title: 'Why does a bank pay interest?', html: para('Banks accept deposits, make loans and provide other financial services. A deposit agreement sets out when the bank must return your money and pay interest.') + para('Interest rates on loans are usually higher than rates on deposits. The difference helps the bank cover its costs and risks.') + ledger([['Deposit amount', 'Money you place in the deposit'], ['Interest income', 'Money the bank adds under the agreed terms']]) };
      return { title: 'Explore a teaching offer.', html: para('Open every condition before continuing. These rules belong to this fictional offer.') + termExplorer() };
    }
    if (lesson === 1) {
      if (step === 0) return { title: 'Different rates in the window.', html: para('One deposit offers 8% per year, another offers 12%. The second rate looks more attractive, but first check the terms and payment rules.') + para('Let’s compare how much you will have on the date you actually need the money.') };
      return { title: 'What does “per year” mean?', html: para('In this example, a fixed rate of 10% per year earns 10 on an initial deposit of 100 over a full teaching year.') + para('For half a year without capitalization:') + '<div class="sqm-equation">100 × 10% × ½ = 5</div>' + ledger([['Original deposit', '100'], ['Interest over 6 months', '5'], ['Amount at the end', '105', 'sqm-row-total']]) + para('There are no top-ups. Interest is calculated on the original 100, so half a year earns half of the annual interest.') };
    }
    if (step === 0) return { title: 'Interest can earn interest, too.', html: para('Sometimes interest is added to the deposit balance. The next interest calculation uses that larger amount. This is called <strong>capitalization</strong>.') + ledger([['Starting deposit', '100'], ['Rate and term', '10% per year for 2 years'], ['Capitalization', 'Once a year'], ['Top-ups', 'None'], ['After year 1', '100 + 10 = 110', 'sqm-row-total']]) };
    return { title: 'What happens to prices?', html: para('<strong>Buying power</strong> means how many goods and services your money can buy.') + para('When prices rise generally, known as inflation, the same amount of money buys less over time. Compare the growth of your balance with changes in prices.') + para('Next, compare the cost of the same teaching basket of purchases at the start and end of a year.') };
  }
  function content(){
    const page=originalContent(),li=ref.index,s=session.step;
    if(s===5&&li!==2)return {title:li===0?'Keep access to the money you need.':'Compare the amount at your date.',html:li===0?ledger([['Available for this week','40'],['Maximum deposit','140 − 40 = 100'],['Early closure','100 returned; interest 0']])+para('Read the payment and early-closure terms before placing money.'):ledger([['200 at 12% for three months','206 returned'],['100 needed as 102 in three months','Short fits; Long closes early at 100']])+para('An annual rate is not the return for every term. Use the actual months and rate schedule.')};
    if(s===5&&li===2){
      page.title='Choose the offer for your date.';
      page.html=(review?para('Short pays 102 after three months: 100 + 2. Long pays 112 after a full year; early closure after three months returns 100.'):para('You have 100 and need 102 in three months. Both offers have no capitalization; early closure returns principal only.')+offers()+choices(quizzes['2:5'].answers))+para('A larger balance does not always buy more. Compare it with the price of the same purchase.');
      if(!review&&session.ready[5])page.html+=para('Next: use your city money to open a deposit.');
    }
    if(s===0&&li===0)page.html+=para('A bank accepts deposits and makes loans. Your deposit agreement sets the return date and interest; the bank uses the difference between lending and deposit rates to cover costs and risks.');
    if(s===0&&li===1)page.html+=para('For 100 at 10% per year without capitalization, six months earns 100 × 10% × ½ = 5. The amount returned is 105; there are no top-ups.');
    if(li===2&&s===3)page.html=para('Buying power is what your money can buy. If prices rise as fast as your balance, the same basket may be all you can afford.')+page.html;
    return page;
  }
  function restoreSession(){
    if(review)return;
    SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>index===q.correct);
    if(ref.index===0){session.ready[2]=session.termsSeen.every(Boolean);if(session.ready[2])session.feedback[2]='You checked all seven conditions. This offer pays 105 at maturity and 100 if closed early.';}
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue() {
    if (review) return true;
    if (ref.index === 0 && session.step === 2) return session.termsSeen.every(Boolean);
    return !quizzes[ref.index + ':' + session.step] || !!session.ready[session.step];
  }
  function feedback(text, good) {
    const el = $('sqk-feedback');
    el.textContent = text;
    el.dataset.tone = good ? 'good' : 'retry'; SaveQuestCourseRuntime.fields(body,'sqk-feedback',!!text&&!good);
  }
  function render(resetScroll = true,persist=true) {
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const current = content();
    $('sqk-title').textContent = current.title;
    $('sqk-meta').textContent = 'Bank & Savings · Lesson ' + (ref.index + 1);
    $('sqk-step').textContent = review ? 'COMPLETED · TAKEAWAY' : SaveQuestCourseRuntime.position(ref,session.step) + ' / ' + SaveQuestCourseRuntime.route(ref).length;
    $('sqk-progress').style.width = (SaveQuestCourseRuntime.position(ref,session.step) / SaveQuestCourseRuntime.route(ref).length * 100) + '%';
    const art = $('sqk-art');
    art.hidden=review||session.step!==0;
    const status = review ? 'completed' : ref.index === 2 && (session.step > 1 || session.ready[1]) ? 'revealed' : 'current';
    art.innerHTML = !art.hidden && typeof renderBankLessonArt === 'function' ? renderBankLessonArt(ref.index, status) : '';
    art.classList.toggle('sqm-art-compact', session.step !== 0);
    body.innerHTML = (!review&&(session.step!==5||ref.index===2)?'<p class="sqm-scenario">Practice scenario</p>':'')+current.html;
    feedback(review ? '' : session.feedback[session.step] || '', !review && !!session.ready[session.step]);
    back.hidden = review || session.step === 0;
    next.disabled = !canContinue();
    next.textContent = review ? 'Back to the building' : session.step === 5 ? (ref.index === 2 ? 'Explore deposits' : 'Complete lesson') : 'Continue';
    if(!review&&persist)sessions.save(sessionKey(ref),session);
    if (globalThis.lucide) globalThis.lucide.createIcons({ attrs: { width: 18, height: 18 } });
    SaveQuestCourseRuntime.present(root,dialog,'sqk',session,review,resetScroll);
  }
  body.addEventListener('click', event => {
    const button = event.target.closest('[data-bank-answer]');
    if (!button || review || !session) return;
    const quiz = quizzes[ref.index + ':' + session.step], index = Number(button.dataset.bankAnswer);
    if (!quiz || !Number.isInteger(index) || !quiz.answers[index]) return;
    session.answers[session.step] = index;
    session.ready[session.step] = index === quiz.correct;
    session.feedback[session.step] = quiz.feedback[index];
    render(false);
  });
  body.addEventListener('toggle', event => {
    const details = event.target;
    if (review || !session || ref.index !== 0 || session.step !== 2 || !details.matches('[data-bank-term]')) return;
    const index = Number(details.dataset.bankTerm);
    if (!Number.isInteger(index) || index < 0 || index >= terms.length) return;
    session.termsOpen[index] = details.open;
    if (details.open) {
      session.termsSeen[index] = true;
      details.querySelector('summary strong').textContent = 'Opened';
    }
    const count = session.termsSeen.filter(Boolean).length;
    $('sqk-terms-status').textContent = 'Opened ' + count + ' of 7 conditions.';
    session.ready[2] = count === 7;
    session.feedback[2] = count === 7 ? 'You have checked all seven conditions. This offer pays 105 at maturity and returns 100 if closed early.' : '';
    feedback(session.feedback[2], session.ready[2]);
    next.disabled = !canContinue();
    sessions.save(sessionKey(ref),session);
  }, true);
  back.addEventListener('click', () => {
    if (!review && session && session.step > 0) { session.step=SaveQuestCourseRuntime.move(ref,session.step,-1); render(); }
  });
  next.addEventListener('click', () => {
    if (review) { dialog.close(); return; }
    if (!session || session.completed || session.completing || !canContinue()) return;
    if (session.step < 5) { session.step=SaveQuestCourseRuntime.move(ref,session.step,1); render(); return; }
    const completedSession = session;
    completedSession.completing = true;
    const completedRef = { ...ref };
    const completed = options.onComplete(completedRef);
    if (!completed) { completedSession.completing = false; return; }
    completedSession.completed = true;
    sessions.delete(sessionKey(completedRef));
    dialog.close();
    if (completedRef.index === 2 && options.onOpenDeposit) options.onOpenDeposit();
  });
  $('sqk-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (options.onClose) options.onClose(); });
  return {
    getResumeStep(value) { const saved = sessions.get(sessionKey(value)); return saved ? SaveQuestCourseRuntime.position(value,saved.step) : null; },
    getRoute(value){return SaveQuestCourseRuntime.route(value);},
    open(value, completed = false) {
      ref = { ...value };
      review = completed;
      if (review) session = { step: 5, answers: {}, ready: {}, feedback: {}, termsSeen: Array(7).fill(true), termsOpen: Array(7).fill(false) };
      else {
        session = sessions.get(sessionKey(ref));
        if (!session) {
          session = { step: 0, answers: {}, ready: {}, feedback: {}, termsSeen: Array(7).fill(false), termsOpen: Array(7).fill(false), completing: false };
          sessions.set(sessionKey(ref), session);
        }
      }
      restoreSession();render(true,false);
      if (!dialog.open) dialog.showModal();
    },
    close() { dialog.close(); }
  };
}
