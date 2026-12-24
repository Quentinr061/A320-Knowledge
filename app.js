let DATA=null, manual="FCOM", session=[], idx=0, answers=[], flags=[], started=0, timerId=null, secondsLeft=0, selected=null, currentOptions=[];
const manuals=["FCOM","FCTM","OM-A","OM-B A320","OM-C"];
const bankStatus={"FCOM":"Imported technical question bank","FCTM":"300 manual-based questions","OM-A":"300 operator procedures questions","OM-B A320":"300 A320 operating questions","OM-C":"300 route and aerodrome questions"};
const $=id=>document.getElementById(id);
function shuffle(a){let x=[...a];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function show(id){["home","quiz","results","help"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
function stats(){let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');$("done").textContent=s.done;$("accuracy").textContent=s.done?Math.round(100*s.right/s.done)+"%":"—";}
function init(){
 fetch("questions.json").then(r=>r.json()).then(d=>{DATA=d;$("count").textContent=d.questions.length;$("reviewCount").textContent=d.reviewQuestions.length;renderTabs();renderBank();stats();});
 $("mode").addEventListener("change",()=>$("timerWrap").classList.toggle("hidden",$("mode").value!=="exam"));
 $("start").onclick=startSession;$("prevQuestion").onclick=()=>goToQuestion(idx-1);$("nextQuestion").onclick=()=>goToQuestion(idx+1);$("flagQuestion").onclick=toggleFlag;$("quit").onclick=()=>finish(true);$("again").onclick=()=>{show("home");stats()};
 $("navHome").onclick=()=>{show("home");setNav("navHome")};$("navBank").onclick=()=>{show("home");setNav("navBank")};$("navHelp").onclick=()=>{show("help");setNav("navHelp")};
}
function setNav(id){["navHome","navBank","navHelp"].forEach(x=>$(x).classList.toggle("active",x===id))}
function renderTabs(){
 $("manualTabs").innerHTML="";
 manuals.forEach(m=>{let b=document.createElement("button");b.className="tab"+(m===manual?" active":"");b.textContent=m;b.onclick=()=>{manual=m;renderTabs();renderBank()};$("manualTabs").appendChild(b)});
}
function renderBank(){
 let items=DATA.questions.filter(q=>q.manual===manual);
 $("bankInfo").innerHTML=`<strong>${items.length} questions available</strong><p class="muted small">Organised by chapter or system. Select a section or use the full manual bank.</p>`;
 let sections=[...new Set(items.map(q=>q.section))].sort();
 $("section").innerHTML='<option value="all">All systems / chapters</option>'+sections.map(s=>`<option value="${esc(s)}">${esc(s)} (${items.filter(q=>q.section===s).length})</option>`).join("");
 $("section").disabled=!items.length;$("amount").disabled=!items.length;$("mode").disabled=!items.length;$("start").disabled=!items.length;
 $("statusInfo").innerHTML=manuals.map(m=>`<p><strong>${m}</strong> — ${DATA.questions.filter(q=>q.manual===m).length} questions</p>`).join("");
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function startSession(){
 let pool=DATA.questions.filter(q=>q.manual===manual&&($("section").value==="all"||q.section===$("section").value));
 if(!pool.length)return;
 let n=$("amount").value==="all"?pool.length:Math.min(+ $("amount").value,pool.length);
 session=shuffle(pool).slice(0,n);idx=0;answers=Array(session.length).fill(null);flags=Array(session.length).fill(false);started=Date.now();selected=null;
 let exam=$("mode").value==="exam";$("quizMode").textContent=exam?"TIMED EXAM":"PRACTICE";$("timer").classList.toggle("hidden",!exam);
 $("questionNavigator").classList.toggle("hidden",exam);$("flagQuestion").classList.toggle("hidden",exam);
 if(exam){secondsLeft=+$("minutes").value*60;updateTimer();timerId=setInterval(()=>{secondsLeft--;updateTimer();if(secondsLeft<=0)finish(false)},1000)}
 show("quiz");renderQuestion();
}
function updateTimer(){let m=Math.floor(secondsLeft/60),s=secondsLeft%60;$("timer").textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
function renderQuestion(){
 let q=session[idx], exam=$("mode").value==="exam", prior=answers[idx];
 selected=prior?prior.selectedOptionIndex:null;
 $("counter").textContent=(idx+1)+" / "+session.length;$("bar").style.width=((idx+1)/session.length*100)+"%";
 $("qsection").textContent=q.section;$("qid").textContent=q.id;$("qtext").textContent=q.question;
 if(prior&&prior.shownOptions)currentOptions=prior.shownOptions.map(original=>({text:q.options[original],correct:original===q.correctIndex,original}));
 else currentOptions=shuffle(q.options.map((text,i)=>({text,correct:i===q.correctIndex,original:i})));
 $("choices").innerHTML="";$("feedback").className="hidden";$("feedback").textContent="";$("reference").classList.add("hidden");$("reference").innerHTML="";
 currentOptions.forEach((o,i)=>{let b=document.createElement("button");b.className="choice";b.innerHTML=`<span class="letter">${"ABCD"[i]}</span><span>${esc(o.text)}</span>`;b.onclick=()=>choose(i,b);if(prior){b.disabled=true;if(o.correct)b.classList.add("correct");else if(i===prior.selectedOptionIndex)b.classList.add("wrong")}$("choices").appendChild(b)});
 if(prior&&!exam)showPracticeFeedback(q,prior);
 $("prevQuestion").disabled=idx===0;$("nextQuestion").disabled=idx===session.length-1;
 $("flagQuestion").textContent=flags[idx]?"⚑ Flagged — tap to unflag":"⚑ Flag question";$("flagQuestion").classList.toggle("flagged",!!flags[idx]);
 renderQuestionSquares();
}
function showPracticeFeedback(q,a){
 $("feedback").className="feedback "+(a.wasCorrect?"good":"bad");$("feedback").textContent=a.wasCorrect?"Correct.":"Incorrect. The correct answer is highlighted.";
 $("reference").classList.remove("hidden");$("reference").innerHTML=`<strong>Manual reference</strong><p class="small">${esc(q.reference||q.source)} · ${esc(q.section)}</p>${q.manual==="FCOM"?`<p class="small"><strong>FCOM PDF page:</strong> ${esc(q.fcomPdfPage||"Not mapped")} · <strong>Match:</strong> ${q.referenceStatus==="candidate"?"Low-confidence candidate":"Automated match; verify"}</p>`:""}<p class="small">${esc(q.explanation||q.options[q.correctIndex])}</p><p class="small muted">Study aid only. Automated FCOM page matching is a locator, not an approved operational reference. Verify against the current controlled FCOM and operator SOP.</p>`;
}
function choose(i,btn){
 if(answers[idx]!==null)return;
 let q=session[idx],correct=currentOptions[i].correct,exam=$("mode").value==="exam";
 answers[idx]={question:q,selectedOptionIndex:i,selected:currentOptions[i].original,correct:q.correctIndex,wasCorrect:correct,shownOptions:currentOptions.map(x=>x.original)};
 [...$("choices").children].forEach((b,j)=>{b.disabled=true;if(currentOptions[j].correct)b.classList.add("correct");else if(j===i)b.classList.add("wrong")});
 if(!exam)showPracticeFeedback(q,answers[idx]);
 renderQuestionSquares();
}
function goToQuestion(target){if(target<0||target>=session.length)return;idx=target;renderQuestion()}
function toggleFlag(){
 if($("mode").value==="exam")return;
 flags[idx]=!flags[idx];$("flagQuestion").textContent=flags[idx]?"⚑ Flagged — tap to unflag":"⚑ Flag question";
 $("flagQuestion").classList.toggle("flagged",!!flags[idx]);renderQuestionSquares();
}
function renderQuestionSquares(){
 if($("mode").value!=="practice")return;
 $("questionSquares").innerHTML="";
 session.forEach((q,i)=>{
  let a=answers[i],b=document.createElement("button");b.type="button";b.className="q-square";
  if(a)b.classList.add(a.wasCorrect?"correct":"incorrect");if(flags[i])b.classList.add("flagged");if(i===idx)b.classList.add("current");
  b.textContent=String(i+1);b.setAttribute("aria-label",`Question ${i+1}${flags[i]?", flagged":""}${a?(a.wasCorrect?", correct":", incorrect"):", unanswered"}`);
  b.onclick=()=>goToQuestion(i);$("questionSquares").appendChild(b);
 });
}
function finish(quit){
 if(timerId){clearInterval(timerId);timerId=null}
 let elapsed=Math.round((Date.now()-started)/1000),right=answers.filter(a=>a&&a.wasCorrect).length,answered=answers.filter(Boolean).length,score=answered?Math.round(right/answered*100):0;
 let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');s.done+=answered;s.right+=right;localStorage.setItem("a320stats",JSON.stringify(s));stats();
 $("score").textContent=score+"%";$("scoreline").textContent=quit?"Session ended early":`${answered} of ${session.length} questions answered`;
 $("right").textContent=right;$("wrong").textContent=answered-right;$("elapsed").textContent=Math.floor(elapsed/60)+"m "+elapsed%60+"s";
 $("reviewList").innerHTML=session.map((q,i)=>{
  let a=answers[i],correctText=q.options[q.correctIndex]||"Not available",status=!a?"UNANSWERED":a.wasCorrect?"CORRECT":"INCORRECT",userText=a?q.options[a.selected]:"No answer selected";
  return `<div class="panel review-card"><div class="qtop"><strong>Question ${i+1}</strong><span class="review-status ${a?(a.wasCorrect?"correct":"incorrect"):"unanswered"}">${status}</span></div><p><strong>${esc(q.question)}</strong></p><p class="small"><strong>Your answer:</strong> ${esc(userText)}</p><p class="small"><strong>Correct answer:</strong> ${esc(correctText)}</p><p class="small muted"><strong>Source:</strong> ${esc(q.reference||q.source)} · ${esc(q.section)}</p><p class="small">${esc(q.explanation||"")}</p>${flags[i]?'<p class="small">⚑ Flagged during practice</p>':""}</div>`;
 }).join("");
 show("results");
}

init();

if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
