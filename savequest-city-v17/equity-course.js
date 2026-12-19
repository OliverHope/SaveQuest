/* Module 4. Fictional, independent teaching situations; amounts exclude tax and fees. */
const SaveQuestEquityModel = Object.freeze({
  ownershipPercent(owned, total) { return total > 0 ? owned / total * 100 : 0; },
  totalCost(quantity, price) { return Math.round(quantity * price * 100) / 100; },
  totalReturn(quantity, buyPrice, sellPrice, dividendPerShare = 0) { return Math.round(quantity * (sellPrice + dividendPerShare - buyPrice) * 100) / 100; },
  marketValue(quantity, price) { return Math.round(quantity * price * 100) / 100; },
  unrealizedChange(quantity, buyPrice, currentPrice) { return Math.round(quantity * (currentPrice - buyPrice) * 100) / 100; },
  availableBudget(wallet, plannedPurchase, reserve) { return Math.max(0, wallet - plannedPurchase - reserve); },
  allowedDecision(decision) { return decision === 'pause' || decision === 'consider'; }
});

function createEquityCourse(root, options = {}) {
  const $ = id => root.querySelector('#' + id);
  const dialog = $('sq4-dialog'), body = $('sq4-body'), next = $('sq4-next'), back = $('sq4-back');
  const sessions = createSaveQuestCourseCache(options.sessionStore,'business'), completedKeys = new Set();
  let ref = null, session = null, review = false;
  const sessionKey = value => String(value.key == null ? value.index : value.key);
  const para = text => '<p class="sqm-copy">' + text + '</p>';
  const ledger = rows => '<div class="sqm-ledger">' + rows.map(([label, value, cls = '']) => '<div class="sqm-ledger-row ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') + '</div>';
  const takeaways = items => '<ul class="sqm-takeaways">' + items.map(text => '<li>' + text + '</li>').join('') + '</ul>';
  const note = para('All companies and events are fictional. Amounts are teaching units, with no taxes or fees. Each situation is independent; results do not carry between tasks.');
  const quizzes = {
    '0:0': {
      title: 'Own a small part of a company.',
      lead: 'Pixel Studio makes games. It issues new shares to raise money for a new project. In this example, the company has exactly <strong>100 identical shares</strong>. You buy <strong>two</strong>. What part of the company do you own?',
      answers: ['2%', '20%', '50%'], correct: [0],
      feedback: ['You own two of the 100 identical shares.', '20% would be 20 shares out of 100. You own two.', 'Half of the company would require 50 of its 100 shares.'],
      solution: '2 ÷ 100 × 100% = 2% of the company.'
    },
    '0:3': {
      title: 'Calculate your total income.',
      lead: 'You bought <strong>two shares at 50 each</strong>, spending <strong>100</strong>. Pixel paid a dividend of <strong>2 per share</strong>, so you received <strong>4</strong>. You then sold both shares at <strong>55 each</strong>, receiving <strong>110</strong>. What is your total income?',
      answers: ['10', '14', '114'], correct: [1],
      feedback: ['You counted the difference between the purchase and sale. Add the dividends actually received: 4.', 'You counted both the sale result and the dividends.', '114 is all the money received. Subtract the original investment of 100.'],
      solution: 'Sale proceeds 110 + dividends 4 − purchase cost 100 = 14 income.'
    },
    '0:4': {
      title: 'Company profit is not yet a payment to you.',
      lead: 'The following year, Pixel makes a profit but decides to use it to develop a new game. No dividends are declared. Must part of that profit automatically be paid to you?',
      answers: ['Yes. Shareholders always receive a payment every year.', 'No. A company making a profit does not mean dividends are automatically paid.'], correct: [1],
      feedback: ['Look at the company’s decision: the money is going into development, and no shareholder payment is planned.', 'A profit belongs to the company until a decision is made to distribute it.'],
      solution: 'No automatic payment is due in this example. Ordinary shares do not guarantee yearly dividends.'
    },
    '1:2': {
      title: 'Better than last year. Below expectations.',
      lead: 'Pixel earned <strong>20</strong> last year. Before the new report, some market participants expected <strong>30</strong>. The company reports a profit of <strong>24</strong>. Which conclusion is correct?',
      answers: ['The share price must rise because profit increased.', 'Profit grew but was below expectations. Participants may revise their valuation of the company.', 'Profit fell compared with last year.'], correct: [1],
      feedback: ['Profit growth is a fact. Participants also consider expectations and other circumstances.', 'Actual profit and expectations are different comparisons.', 'Compare the actual figures: 24 is greater than 20. The result fell short of expectations.'],
      solution: '24 is above last year’s 20 but below the expected 30. The business improved, yet some buyers expected more. This may affect price, but cannot predict its direction with certainty. Expectations are estimates, not established future results.'
    },
    '1:4': {
      title: 'The price changed again. Now you sell.',
      lead: 'Later, the available selling price becomes <strong>42 per share</strong>. You sell both shares. You originally bought <strong>two at 50</strong>, spending <strong>100</strong>. There were <strong>no dividends</strong>. What is the final result?',
      answers: ['A loss of 10', 'A loss of 16', 'A profit of 16'], correct: [1],
      feedback: ['The value was down by 10 when the price was 45. You sold later at 42.', 'The sale brought in less than the purchase cost.', 'You received less from the sale than you spent buying. The difference is negative.'],
      solution: '2 × 42 = 84 received. 84 − 100 = −16: a realized loss of 16.'
    },
    '2:2': {
      title: 'Separate a fact from a claim.',
      lead: 'You open Pixel’s official statement: <strong>“Pixel is in talks with a new partner. The contract has not been signed.”</strong> What does this statement confirm?',
      answers: ['The contract has already been signed.', 'The company is in talks; there is no result yet.', 'The share price will rise by 30% tomorrow.'], correct: [1],
      feedback: ['The statement explicitly says the contract has not been signed.', 'The official statement confirms talks, not a signed contract.', 'The statement concerns negotiations. It does not confirm a price forecast.'],
      solution: 'Talks are continuing; the contract is not signed. The post presented an unconfirmed event as completed. Even a confirmed contract would not determine an exact future share price. Check company reports and official disclosures, comparing several sources.'
    },
    '2:3': {
      title: 'Check the money in your plan.',
      lead: 'Your teaching wallet holds <strong>200</strong>. Under your plan, <strong>120</strong> is needed for a purchase next week and <strong>40</strong> stays as a reserve. The rest is available for an investment experiment. How much remains within this plan?',
      answers: ['40', '80', '200'], correct: [0],
      feedback: ['You kept both the purchase money and the reserve separate.', 'You kept the purchase money, but still need to leave the planned reserve of 40.', 'That is the full wallet. Most of it already has another purpose.'],
      solution: '200 − 120 − 40 = 40 available under this task’s plan. Having this remainder does not mean you have to invest it.'
    },
    '2:4': {
      title: 'Choose your next action.',
      lead: 'You checked the statement and calculated your budget. What will you do?',
      answers: ['Pause. Wait for more information and return to the decision later.', 'Consider a purchase within 40. Study the business and risks first; proceed only if the idea remains clear, accepting that the money may be lost.', 'Buy with all 200. The post promised quick growth, so I need to hurry.'], correct: [0, 1],
      feedback: ['A pause is a valid decision. You do not have to trade after every news item.', 'You are considering your budget and checking information. A limit does not guarantee a profit, but helps you follow your plan.', 'This relies on an unconfirmed promise and uses money for next week’s purchase and your reserve. Return to the facts and your budget.'],
      solution: 'Both pausing and considering a researched purchase within 40 fit this task. Judge the decision by checking facts, goals, timing and possible loss—not by where the price happens to go later.'
    }
  };
  function choices(items) {
    return '<div class="sqm-options">' + items.map((text, index) => '<button type="button" class="sqm-option" data-equity-answer="' + index + '" aria-pressed="' + (session.answers[session.step] === index) + '"><span class="sqm-option-letter" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span><span>' + text + '</span></button>').join('') + '</div>';
  }
  const summaries = [
    ['A shareholder is a co-owner of a company.', 'Your result can include dividends actually paid and the difference between buying and selling prices.', 'Neither dividends nor a sale at a profit is guaranteed.'],
    ['Separate business results, market expectations and price, and your own buying and selling result.', 'A lower share price does not automatically make a share a good deal. The reasons for a decline may persist.', 'Before a sale, the change in market value is unrealized. A return to your purchase price is not guaranteed.'],
    ['Check what is known and what is only assumed.', 'Match a purchase to your goal and the time when you need the money.', 'Calculate the amount available under your plan and consider the possibility of loss.', 'Other people’s excitement does not oblige you to buy. A pause is a valid choice.']
  ];
  function simulation() {
    const price = session.simPrice, changed = price === 45;
    return para('In this separate example, you bought <strong>two shares at 50</strong>, spending <strong>100</strong>. There have been <strong>no dividends</strong>. Move the price from 50 to 45 to inspect what changes before a sale.') +
      '<label class="sqm-copy" for="sq4-price">Price per share: <strong>' + price + '</strong></label><input id="sq4-price" type="range" min="45" max="50" step="5" value="' + price + '" aria-label="Current price per share, from 50 to 45">' +
      ledger([['Purchase cost', '100'], ['Current value of two shares', String(SaveQuestEquityModel.marketValue(2, price))], ['Change in value', changed ? '−10' : '0'], ['Money received from selling', 'No sale has occurred']]) +
      (changed ? para('The market value has already fallen by 10. Until you sell, this result is <strong>unrealized</strong>: your later selling price may be higher or lower. Returning to the purchase price is not guaranteed.') : para('The purchase price and market price currently match. Change the price to inspect the new value.'));
  }
  function originalContent() {
    const lesson = ref.index, step = session.step, quiz = quizzes[lesson + ':' + step];
    if (step === 5) {
      let html = takeaways(summaries[lesson]);
      if (review && lesson === 0) html += ledger([['Ownership example', '2 of 100 shares = 2%'], ['Income example', '110 + 4 − 100 = 14'], ['Dividends', 'Not automatic or guaranteed']]);
      if (review && lesson === 1) html += ledger([['Profit / expected profit', '24 / 30; last year: 20'], ['Two shares valued at 45', '90; change −10; not yet sold'], ['Two shares sold at 42', '84 − 100 = −16; no dividends']]);
      if (review && lesson === 2) html += para('The contract was not signed. From 200, keep 120 for next week’s purchase and 40 as a reserve: 40 remains. Both a pause and considering a researched purchase within 40 fit the plan.');
      if (lesson === 2) html += '<div class="sqm-unlock"><i data-lucide="lock-keyhole-open" aria-hidden="true"></i><div><strong>City company shares ' + (review ? 'unlocked' : 'ready to unlock') + '</strong><span>Study businesses, events and risks. Then choose: buy, keep researching, or stay with your money.</span></div></div>' + para('Your learning reward is for completing and reviewing decisions. More trades or a lucky purchase do not increase it.');
      return { title: lesson === 2 ? 'Let your plan lead the decision.' : 'Take this with you.', html };
    }
    if (quiz) return { title: quiz.title, html: para(quiz.lead) + (lesson === 0 && step === 0 ? note : '') + (lesson === 2 && step === 4 ? ledger([['Official statement', 'Talks continue; the contract is not signed'], ['Wallet', '200'], ['Purchase next week', '120'], ['Planned reserve', '40'], ['Available within this plan', '200 − 120 − 40 = 40']]) : '') + choices(quiz.answers) };
    if (lesson === 0 && step === 1) return { title: 'A share and a bond mean different roles.', html: para('A <strong>share</strong> gives you ownership in a company. Its owner is a shareholder. The company does not promise to return your purchase price on a certain date. The share price can rise or fall.') + ledger([['Company bond', 'Creditor: the company has debt obligations to you'], ['Company share', 'Co-owner: participate through share value and possible payments']]) + para('At the start of this story, the company sold new shares. In an ordinary market purchase, the seller may be another investor.') };
    if (lesson === 0) return { title: 'Two possible sources of income.', html: para('<strong>Dividends:</strong> a company may distribute part of its profit to shareholders. Payments on ordinary shares are optional: it may fund development, reduce dividends or pay none.') + para('<strong>Selling above your purchase price:</strong> a higher sale price can produce a gain. Selling for less produces a loss.') + ledger([['Dividends', 'Money actually paid to you'], ['Sale', 'Money received compared with your purchase cost']]) };
    if (lesson === 1 && step === 0) return { title: 'Same company. A different price.', html: para('Yesterday one share cost <strong>50</strong>. Today it costs <strong>45</strong>. Pixel is still operating and its game is selling. Why might the price fall?') + para('Look beyond the company’s results to what buyers expected. A good news item alone does not guarantee a price rise.') };
    if (lesson === 1 && step === 1) return { title: 'How does a market price emerge?', html: para('A trade happens when a buyer and seller agree on a price. When buyers offer more, trade prices may rise. When they will buy only more cheaply, prices may fall.') + para('Business results, expectations of future profits and wider market events all influence decisions. A price can change even before an expected event occurs.') };
    if (lesson === 1) return { title: 'What changed before you sold?', html: simulation() };
    if (step === 0) return { title: '“Everyone has already bought.”', html: '<div class="sqm-ledger" aria-label="Fictional social media post">' + para('“Pixel signed a huge contract! The shares will definitely rise 30% tomorrow. Everyone is buying—hurry!”') + '</div>' + para('You may feel that waiting means missing an opportunity. This is <strong>FOMO: fear of missing out</strong>. Urgency and the popularity of a recommendation are reasons to pause and check it.') + note };
    return { title: 'Three questions before a decision.', html: takeaways(['<strong>What am I buying, and why?</strong> Can I explain the idea in my own words?', '<strong>When will I need this money?</strong> Does the purchase fit my goals?', '<strong>What happens if the price falls?</strong> Do I understand possible losses and what they would mean for my budget?']) + para('A popular author’s recommendation does not answer these questions for you.') };
  }
  function content(){
    const page=originalContent(),li=ref.index,s=session.step;
    if(s===5){
      if(li===0)return {title:'Count money actually received.',html:ledger([['Ownership','2 of 100 shares = 2%'],['Sale and dividends, less cost','110 + 4 − 100 = 14']])+para('A shareholder is a co-owner, not a lender. Company profit does not automatically become a dividend; a profitable sale is not guaranteed.')};
      if(li===1)return {title:'The sale fixes your result.',html:ledger([['Two shares before sale at 45','90; change −10'],['Two shares sold at 42','84 − 100 = −16']])+para('Until sale, the change is unrealized. Business results, expectations and your own buying and selling result are different comparisons.')};
      const chosen=session.answers[4];return {title:'Let facts and your budget lead.',html:para(chosen===0?'You chose to pause and wait for more information.':chosen===1?'You chose to research a purchase within 40, accepting possible loss.':'Both pausing and researching a purchase within 40 fit this task.')+ledger([['Available under this plan','200 − 120 − 40 = 40'],['Confirmed fact','Talks continue; no signed contract']])+para('Check the business, when you need the money and the loss you could bear. A popular post does not answer these questions.')+(!review?para('Next: use your city money to explore companies.'): '')};
    }
    if(li===0&&s===0&&session.ready[0])page.html+=para('A share makes you a co-owner; a bond makes you a creditor. The company raised money by issuing shares. In a later market purchase the seller may be another investor. Your result can include dividends paid and the difference between purchase and sale prices. Neither is guaranteed.');
    if(li===1&&s===0)page.html+=para('A market trade happens when buyer and seller agree on price. Results, expectations and wider events affect what each side will accept, sometimes before an expected event happens.');
    if(li===2&&s===0)page.html+=para('Before deciding, check what you are buying, when you will need the money and what a price fall would change in your budget.');
    return page;
  }
  function restoreSession(){
    if(review)return;
    SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>q.correct.includes(index));
    if(ref.index===1&&session.simSeen){session.ready[3]=true;}
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue() {
    if (review) return true;
    if (ref.index === 1 && session.step === 3) return session.simSeen;
    return !quizzes[ref.index + ':' + session.step] || !!session.ready[session.step];
  }
  function render(resetScroll = true,persist=true) {
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const current = content();
    $('sq4-title').textContent = current.title;
    $('sq4-meta').textContent = 'Own a Business · Lesson ' + (ref.index + 1);
    $('sq4-step').textContent = review ? 'COMPLETED · TAKEAWAY' : SaveQuestCourseRuntime.position(ref,session.step) + ' / ' + SaveQuestCourseRuntime.route(ref).length;
    $('sq4-progress').style.width = (SaveQuestCourseRuntime.position(ref,session.step) / SaveQuestCourseRuntime.route(ref).length * 100) + '%';
    const art = $('sq4-art');
    art.hidden=review||session.step!==0;
    art.innerHTML = !art.hidden && typeof renderEquityLessonArt === 'function' ? renderEquityLessonArt(ref.index, review ? 'completed' : 'current') : '';
    art.classList.toggle('sqm-art-compact', session.step !== 0);
    body.innerHTML = (!review&&session.step!==5?'<p class="sqm-scenario">Practice scenario</p>':'')+current.html;
    const feedback = $('sq4-feedback');
    feedback.textContent = review ? '' : session.feedback[session.step] || '';
    feedback.dataset.tone = !review && session.ready[session.step] ? 'good' : 'retry';
    back.hidden = review || session.step === 0;
    next.disabled = !canContinue();
    next.textContent = review ? 'Back to the building' : session.step === 5 ? (ref.index === 2 ? 'Explore companies' : 'Complete lesson') : ref.index === 2 && session.step === 0 ? 'Check the message' : ref.index === 1 && session.step === 0 ? 'Find out why' : 'Continue';
    if(!review&&persist)sessions.save(sessionKey(ref),session);
    if (globalThis.lucide) globalThis.lucide.createIcons({ attrs: { width: 18, height: 18 } });
    SaveQuestCourseRuntime.present(root,dialog,'sq4',session,review,resetScroll);
  }
  body.addEventListener('click', event => {
    const button = event.target.closest('[data-equity-answer]');
    if (!button || review || !session) return;
    const quiz = quizzes[ref.index + ':' + session.step], index = Number(button.dataset.equityAnswer);
    if (!quiz || !Number.isInteger(index) || index < 0 || index >= quiz.answers.length) return;
    session.answers[session.step] = index;
    session.ready[session.step] = quiz.correct.includes(index);
    session.feedback[session.step] = quiz.feedback[index] + ' ' + quiz.solution;
    render(false);
  });
  body.addEventListener('change', event => {
    if (review || !session || ref.index !== 1 || session.step !== 3 || event.target.id !== 'sq4-price') return;
    const price = Number(event.target.value);
    if (price !== 45 && price !== 50) return;
    session.simPrice = price;
    if (price === 45) session.simSeen = true;
    render(false);
  });
  back.addEventListener('click', () => { if (!review && session && session.step > 0) { session.step=SaveQuestCourseRuntime.move(ref,session.step,-1); render(); } });
  next.addEventListener('click', () => {
    if (review) { dialog.close(); return; }
    if (!session || session.completed || session.completing || !canContinue()) return;
    if (session.step < 5) { session.step=SaveQuestCourseRuntime.move(ref,session.step,1); render(); return; }
    const completedSession = session, completedRef = { ...ref };
    completedSession.completing = true;
    if (!options.onComplete(completedRef)) { completedSession.completing = false; return; }
    completedSession.completed = true;
    completedKeys.add(sessionKey(completedRef));
    sessions.delete(sessionKey(completedRef));
    dialog.close();
    if (completedRef.index === 2 && options.onOpenTool) options.onOpenTool();
  });
  $('sq4-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (options.onClose) options.onClose(); });
  return {
    getResumeStep(value) { const saved = sessions.get(sessionKey(value)); return saved ? SaveQuestCourseRuntime.position(value,saved.step) : null; },
    getRoute(value){return SaveQuestCourseRuntime.route(value);},
    open(value, completed) {
      if (!value || value.id !== 'business' || !Number.isInteger(value.index) || value.index < 0 || value.index > 2) return;
      ref = { ...value };
      review = completed === undefined ? completedKeys.has(sessionKey(ref)) : !!completed;
      if (review) session = { step: 5, answers: {}, ready: {}, feedback: {}, simPrice: 45, simSeen: true };
      else {
        session = sessions.get(sessionKey(ref));
        if (!session) {
          session = { step: 0, answers: {}, ready: {}, feedback: {}, simPrice: 50, simSeen: false, completing: false };
          sessions.set(sessionKey(ref), session);
        }
      }
      restoreSession();render(true,false);
      if (!dialog.open) dialog.showModal();
    },
    close() { dialog.close(); }
  };
}
