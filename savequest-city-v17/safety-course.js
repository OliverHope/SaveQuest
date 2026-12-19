/* Optional safety lessons. All messages and data choices are fictional examples. */
function createSafetyCourse(root, options = {}) {
  const $ = id => root.querySelector('#' + id);
  const dialog = $('sqs-dialog'), body = $('sqs-body'), next = $('sqs-next'), back = $('sqs-back');
  const sessions = createSaveQuestCourseCache(options.sessionStore,null), completedKeys = new Set();
  let ref = null, session = null, review = false;
  const key = value => String(value.key == null ? value.id + ':' + value.index : value.key);
  const para = text => '<p class="sqm-copy">' + text + '</p>';
  const list = items => '<ul class="sqm-takeaways">' + items.map(text => '<li>' + text + '</li>').join('') + '</ul>';
  const ledger = rows => '<div class="sqm-ledger">' + rows.map(([label, text]) => '<div class="sqm-ledger-row"><span>' + label + '</span><strong>' + text + '</strong></div>').join('') + '</div>';
  const quote = (label, text) => '<div class="sqm-ledger" role="note" aria-label="' + label + '">' + para('“' + text + '”') + '</div>';
  const offer = 'Invest 100 and get 150 in one week. The return is guaranteed, with no risk! This offer lasts only five more minutes. I’ll send the payment details privately.';
  const call = 'This is your bank’s security team. There is a suspicious transaction on your account. Transfer your money to a protected account immediately. Stay on the call and tell nobody, or you will disrupt the investigation.';
  const friend = 'I urgently need 80. Send it using these payment details. Don’t call me; it’s inconvenient right now.';
  const names = {flags:'Red Flags',pause:'Pause & Check',security:'Protect Your Data'};
  const finalLabels = {flags:'Save my checking checklist',pause:'Save my action plan',security:'Save my data protection checklist'};
  const notes = para('All messages are fictional. Use the prepared choices only. No real passwords, codes or banking information are needed. Mistakes never spend your game money.');
  const takeaways = {
    flags: ['Stop before sending money or data.', 'Check the organization and the offer through a trusted channel you find independently.', 'Guaranteed high returns with no risk, urgency and unclear terms are reasons to pause. HTTPS and familiar logos do not establish trust.'],
    pause: ['You may end the conversation and refuse to act immediately.', 'Check independently through a familiar official app or a previously known contact.', 'Ask someone you trust for help. If money or account access is affected, contact the bank or payment service promptly through a trusted channel.'],
    security: ['Ask who needs the data, why they need it and whether the task can work without it.', 'Use a long, unique password for each important account, enable two-factor protection and keep backup codes secure.', 'Never send access secrets to a person in a call or chat. Deny a login request you did not initiate, then check the account independently.']
  };
  const quizzes = {
    'flags:2': {
      title:'Find the reasons to stop.',
      lead:'Which details in this message give you a reason to stop? Select all that apply, then check your choices.',
      context:() => quote('Fictional investment message',offer),
      answers:['“The return is guaranteed, with no risk.”','“Only five minutes remain.”','It is unclear who receives the money and what terms apply.','The message has a bright visual design.'],
      multi:true,correct:[0,1,2]
    },
    'flags:4': {
      title:'It looks official. Is it verified?',
      lead:'The offer’s page has a familiar logo and its address starts with HTTPS. Is that enough to consider the offer checked?',
      context:() => ledger([['Page appearance','A familiar logo and neat design'],['Connection','HTTPS']]),
      answers:['Yes. A protected connection proves the company is trustworthy.','No. Check the organization and the offer separately.'],correct:[1],
      feedback:['Separate two questions: is the connection protected, and can you trust whoever is on the other side? HTTPS protects data in transit; it does not prove that the owner is honest.','HTTPS protects data sent between your browser and the site. It does not confirm the owner’s honesty. Familiar names, logos and neat design can also appear on fake pages.']
    },
    'pause:2': {
      title:'What should you do first?',
      lead:'How will you respond to this call?',
      context:() => quote('Fictional bank security call',call),
      answers:['Transfer a small amount to test the recipient.','Ask for an employee ID and keep following the caller’s instructions.','End the call and contact the bank myself through a familiar official app or a known official contact.'],correct:[2],
      feedback:['Even a small transfer does not verify the recipient’s identity or their promises. Stop following the instructions and take the check outside this call.','A document supplied during the same call is not an independent check. Stop following the instructions first, then contact the bank through a trusted channel.','Take the check outside the call. Do not use a number or link supplied by the caller. Open your familiar bank app or use a previously known official contact.']
    },
    'pause:3': {
      title:'Now a friend’s profile sends a message.',
      lead:'How can you check this request before sending money?',
      context:() => quote('Fictional message from a friend’s profile',friend),
      answers:['Send it. The name and photo are familiar.','Contact my friend another way, such as a previously saved phone number.'],correct:[1],
      feedback:['Try to confirm the request outside this conversation. A familiar name and photo do not show who is writing now. If you cannot reach your friend independently, the transfer can wait.','A familiar profile does not confirm who is writing. Contacting your friend independently checks the request itself. If you cannot verify it, wait before transferring.']
    },
    'security:2': {
      title:'Choose only what this task needs.',
      lead:'You want to subscribe to game news by email. Which prepared data item is needed for that task?',
      context:() => ledger([['Task','Receive a newsletter by email'],['Requested by the form','Email address, home address, email password and login code']]),
      answers:['Email address.','Home address.','Password for the email account.','Email login code.'],correct:[0],
      feedback:['The address lets the service deliver emails. There is no physical delivery, so it does not need your home address. Your password and login code allow access to the account; a newsletter does not need them.','There is no physical delivery in this task. A home address is not needed to receive email.','This information allows someone to sign in to your email account. Do not give it to the newsletter service. An email address is enough for delivery.','A login code can allow access to your email account. Do not give it to the newsletter service. An email address is enough for delivery.']
    },
    'security:4': {
      title:'An unexpected login request.',
      lead:'You have not opened the account or tried to sign in. A notification asks: “Approve a login from a new device?” What will you do?',
      context:() => ledger([['Your action','You did not try to sign in'],['Notification','Approve a login from a new device?']]),
      answers:['Approve it so the notification goes away.','Deny it and check the account’s security myself through the official service.'],correct:[1],
      feedback:['The notification asks you to authorize an action. Approving it does not cancel the login attempt; it may permit someone else to sign in. Deny it and check the account independently.','An approval could allow someone else to sign in. If you did not start the action, do not approve it. Check account activity and settings in your familiar app or on the official site you open yourself.']
    }
  };
  function choices(quiz) {
    return '<div class="sqm-options"' + (quiz.multi ? ' role="group" aria-label="Select all reasons to stop"' : '') + '>' + quiz.answers.map((text,index) => {
      const selected = quiz.multi ? !!session.selected[index] : session.answers[session.step] === index;
      return '<button type="button" class="sqm-option" data-safety-answer="' + index + '" aria-pressed="' + selected + '"><span class="sqm-option-letter" aria-hidden="true">' + (quiz.multi ? (selected ? '✓' : '+') : String.fromCharCode(65 + index)) + '</span><span>' + text + '</span></button>';
    }).join('') + '</div>' + (quiz.multi ? '<button type="button" class="sqm-option" data-safety-check>Check my choices</button>' : '');
  }
  function helpSteps() {
    return list([
      '<strong>Stop following the instructions.</strong> Do not send more money or codes.',
      '<strong>If money or bank access is affected, contact your bank or payment service immediately through a trusted channel.</strong> Explain what happened and which data you shared. Ask them to protect access and check whether the transaction can be stopped or disputed. A refund is not guaranteed.',
      '<strong>If you shared a password, change it from a trusted device.</strong> Replace it in other accounts where you reused it. If you have lost access, use the official recovery process.',
      '<strong>Ask a trusted adult for help.</strong> Getting support matters now.',
      '<strong>Keep the messages and transaction details</strong> for getting help. Do not publish secret information.'
    ]);
  }
  function originalContent() {
    const id=ref.id,step=session.step,quiz=quizzes[id+':'+step];
    if(step===5) {
      let html=list(takeaways[id]);
      if(id==='flags') html+=para('A high percentage alone cannot identify a scammer with certainty. Promises of high returns without risk, pressure and opaque terms are enough reason to withhold payment until you have checked.');
      if(id==='pause') html+=para('Pressure does not oblige you to keep talking. A pause and a conversation with someone you trust can help you check the situation. If you shared a password, change it from a trusted device; preserve the messages. A refund is not guaranteed.');
      if(id==='security') html+=para('When you initiate a login or transaction yourself, check exactly what you are approving. Enter a code yourself in the verified official interface; do not forward it to a person asking to “help with a check”.');
      html+=para(review?'Your saved checklist. You can return to it from your profile.':'Save this short checklist so you can return to it from your profile.');
      return {title:id==='flags'?'Stop → check independently → decide.':id==='pause'?'You are allowed to pause.':'Keep access under your control.',html};
    }
    if(quiz) return {title:quiz.title,html:para(quiz.lead)+quiz.context()+choices(quiz)};
    if(id==='flags') {
      if(step===0)return {title:'An offer that sounds too good.',html:quote('Fictional investment message',offer)+para('The message promises a fast result and rushes your decision. Which details should be checked before sending money?')+notes};
      if(step===1)return {title:'Look at the promises, pressure and terms.',html:list(['<strong>A large return with no risk.</strong> The offer hides the possibility of losses.','<strong>No time to think.</strong> A timer pushes you to act before checking.','<strong>An unclear recipient and purpose.</strong> The organization, terms and source of returns are not explained.'])+para('Unusually high guaranteed returns are a common sign of investment scams. Urgency is also a reason to stop and check.')};
      return {title:'Make the check independent.',html:list(['<strong>1. Stop.</strong> Do not send money or data while you investigate.','<strong>2. Leave the suggested route.</strong> Open a known app or organization’s site yourself. Contact details in the suspicious message are not suitable for checking it.','<strong>3. Ask about the terms.</strong> Who receives the money? Where should the return come from? What costs and risks apply?','<strong>4. If you cannot confirm it, decline the action.</strong>'])+para('If the message claims to come from a familiar organization, contact it through a trusted channel you find independently.')};
    }
    if(id==='pause') {
      if(step===0)return {title:'“You must save your money now.”',html:quote('Fictional bank security call',call)+notes};
      if(step===1)return {title:'Recognize the pressure.',html:ledger([['Fear','“You will lose your money.”'],['Urgency','“Act right now.”'],['Isolation','“Stay on the call and do not ask anyone.”']])+para('A request to move money to “protect” it is a known scam scenario. Check through an official channel you open independently.')};
      return {title:'If you already sent money or shared data.',html:para('You can stop and get help. Open the action plan before continuing.')+'<button type="button" class="sqm-option" data-safety-help aria-expanded="'+session.helpSeen+'">If it already happened</button>'+(session.helpSeen?helpSteps():'')};
    }
    if(step===0)return {title:'Why does this service need the data?',html:para('You want to subscribe to news about a financial game. The form asks for your email address, home address, email password and login code.')+para('Which data is actually needed for this task?')+notes};
    if(step===1)return {title:'Different data. Different rules.',html:ledger([['Content to share','A made-up nickname, avatar or achievement without personal details: share if you want to.'],['Personal information','Email, phone or home address: share for a clear reason with a verified recipient.'],['Access secrets','Passwords, PINs, login and confirmation codes, backup codes: do not send to someone in a call or chat.']])+para('A login code may open access to your account. It confirms an action you chose; it is not proof to a caller that you can be trusted.')};
    return {title:'Protect the way in.',html:list(['<strong>Use a long, unique password for each important account.</strong> A password manager can help create and keep different passwords.','<strong>Enable two-factor protection.</strong> It adds an extra check when signing in.','<strong>Keep backup codes in a secure place.</strong> You may need them to recover access.'])+para('When you start a login or transaction, check what you are approving. Enter the code yourself in a verified official interface. Do not forward it to someone who asks to “help with a check”.')};
  }
  function content(){
    const page=originalContent(),id=ref.id,s=session.step;
    if(s===5){
      if(id==='flags')return {title:'Pause, check independently, then decide.',html:list(['Do not send money or data under pressure.','Check the organization, recipient, terms and source of returns through a trusted channel you find yourself.','A logo or HTTPS connection does not verify the offer.'])+para('High returns alone do not prove fraud. Risk-free promises, urgency and unclear terms are reasons to withhold payment until checked.')+para(review?'Saved in your profile.':'Save this checklist in your profile.')};
      if(id==='pause')return {title:'End the pressure. Get help.',html:list(['Stop following the instructions and contact the bank or friend independently.','If money or access was affected, contact the bank or payment service promptly through a trusted channel. A refund is not guaranteed.','Change shared passwords from a trusted device, keep the messages and ask a trusted adult for help.'])+para(review?'Saved in your profile.':'Save this action plan in your profile.')};
      return {title:'Keep access under your control.',html:list(['Share only the data the task needs with a verified recipient.','Use long, unique passwords and two-factor protection; keep backup codes secure.','Deny a login you did not start. Enter codes only in the verified service for an action you chose; never forward them to a caller.'])+para(review?'Saved in your profile.':'Save this data checklist in your profile.')};
    }
    if(s===0&&id==='flags')page.html+=para('Look for a risk-free promise, pressure to decide and unclear payment terms. A protected connection and neat design cannot verify the sender.');
    if(s===0&&id==='pause')page.html+=para('The caller combines fear, urgency and isolation. A request to transfer money to “protect” it is a scam scenario; check with the bank independently.');
    if(s===0&&id==='security')page.html+=para('An email address can be needed to deliver email. A home address needs a separate reason. Passwords and login codes give access and are not needed for a newsletter.');
    if(s===4&&id==='flags')page.html=para('Stop, leave the supplied link or phone number, and find the organization through a trusted route yourself. Check the recipient, terms, costs and risks; decline if you cannot confirm them.')+page.html;
    return page;
  }
  function restoreSession(){
    if(review)return;
    const checked=SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>q.correct.includes(index));
    if(ref.id==='flags'&&checked[2]){const missing=[0,1,2].some(i=>!session.selected[i]),appearance=!!session.selected[3];session.ready[2]=!missing&&!appearance;session.feedback[2]=session.ready[2]?'You found all three: a risk-free promise, time pressure and unclear payment terms. Bright design alone does not establish whether an offer is reliable.':appearance?'Appearance cannot establish an offer’s reliability. Check its content and source: the promises, the decision deadline and who receives the money.':'Look again at the promises, the decision deadline and the information about who receives the money. Select every reason to stop.';}
    if(ref.id==='pause'&&session.helpSeen){session.ready[4]=true;session.feedback[4]='Stop the instructions, use trusted contacts, protect access and keep the evidence.';}
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue(){if(review)return true;if(ref.id==='pause'&&session.step===4)return session.helpSeen;return !quizzes[ref.id+':'+session.step]||!!session.ready[session.step];}
  function feedback(text,good){const el=$('sqs-feedback');el.textContent=text;el.dataset.tone=good?'good':'retry';SaveQuestCourseRuntime.fields(body,'sqs-feedback',!!text&&!good);}
  function render(resetScroll=true,persist=true){
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const current=content();$('sqs-title').textContent=current.title;$('sqs-meta').textContent=names[ref.id]+' · Optional lesson';
    $('sqs-step').textContent=review?'COMPLETED · SAVED CHECKLIST':SaveQuestCourseRuntime.position(ref,session.step)+' / '+SaveQuestCourseRuntime.route(ref).length;$('sqs-progress').style.width=(SaveQuestCourseRuntime.position(ref,session.step)/SaveQuestCourseRuntime.route(ref).length*100)+'%';
    const art=$('sqs-art');
    art.hidden=review||session.step!==0;art.innerHTML=!art.hidden&&typeof renderSafetyLessonArt==='function'?renderSafetyLessonArt(ref.id,review?'completed':'current'):'';art.classList.toggle('sqm-art-compact',session.step!==0);
    body.innerHTML=(!review&&session.step!==5?'<p class="sqm-scenario">Practice scenario</p>':'')+current.html;feedback(review?'':session.feedback[session.step]||'',!review&&!!session.ready[session.step]);back.hidden=review||session.step===0;next.disabled=!canContinue();
    next.textContent=review?'Back to the building':session.step===5?finalLabels[ref.id]:session.step===0?(ref.id==='flags'?'Examine the offer':ref.id==='pause'?'Choose an action':'Check the request'):'Continue';
    if(!review&&persist)sessions.save(key(ref),session);
    if(globalThis.lucide)globalThis.lucide.createIcons({attrs:{width:18,height:18}});SaveQuestCourseRuntime.present(root,dialog,'sqs',session,review,resetScroll);
  }
  body.addEventListener('click',event=>{
    if(review||!session)return;
    if(event.target.closest('[data-safety-help]')&&ref.id==='pause'&&session.step===4){session.helpSeen=true;session.ready[4]=true;session.feedback[4]='You can stop the instructions and ask for help. Use trusted contacts, protect access and keep the evidence.';render(false);return;}
    const quiz=quizzes[ref.id+':'+session.step];if(!quiz)return;
    if(event.target.closest('[data-safety-check]')&&quiz.multi){
      const appearance=!!session.selected[3],missing=quiz.correct.some(index=>!session.selected[index]);const correct=!appearance&&!missing;
      session.ready[session.step]=correct;
      session.feedback[session.step]=correct?'You found all three: a risk-free promise, time pressure and unclear payment terms. Bright design alone does not establish whether an offer is reliable.':appearance?'Appearance cannot establish an offer’s reliability. Check its content and source: the promises, the decision deadline and who receives the money.':'Look again at the promises, the decision deadline and the information about who receives the money. Select every reason to stop.';
      render(false);return;
    }
    const button=event.target.closest('[data-safety-answer]');if(!button)return;const index=Number(button.dataset.safetyAnswer);if(!Number.isInteger(index)||index<0||index>=quiz.answers.length)return;
    if(quiz.multi){session.selected[index]=!session.selected[index];session.ready[session.step]=false;session.feedback[session.step]='';render(false);return;}
    session.answers[session.step]=index;session.ready[session.step]=quiz.correct.includes(index);session.feedback[session.step]=quiz.feedback[index];render(false);
  });
  back.addEventListener('click',()=>{if(!review&&session&&session.step>0){session.step=SaveQuestCourseRuntime.move(ref,session.step,-1);render();}});
  next.addEventListener('click',()=>{
    if(review){dialog.close();return;}if(!session||session.completed||session.completing||!canContinue())return;
    if(session.step<5){session.step=SaveQuestCourseRuntime.move(ref,session.step,1);render();return;}
    const finished=session,completedRef={...ref};finished.completing=true;
    if(!options.onComplete||!options.onComplete(completedRef)){finished.completing=false;return;}
    finished.completed=true;completedKeys.add(key(completedRef));sessions.delete(key(completedRef));dialog.close();
  });
  $('sqs-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{if(options.onClose)options.onClose();});
  return {
    getResumeStep(value){const saved=sessions.get(key(value));return saved?SaveQuestCourseRuntime.position(value,saved.step):null;},
    getRoute(value){return SaveQuestCourseRuntime.route(value);},
    open(value,completed){
      if(!value||!Object.hasOwn(names,value.id)||value.index!==0)return;
      ref={...value};review=completed===undefined?completedKeys.has(key(ref)):!!completed;
      if(review)session={step:5,answers:{},ready:{},feedback:{},selected:{},helpSeen:true};
      else{session=sessions.get(key(ref));if(!session){session={step:0,answers:{},ready:{},feedback:{},selected:{},helpSeen:false,completing:false};sessions.set(key(ref),session);}}
      restoreSession();render(true,false);if(!dialog.open)dialog.showModal();
    },
    close(){dialog.close();}
  };
}
