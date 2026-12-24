let DATA=null, manual="FCOM", session=[], idx=0, answers=[], started=0, timerId=null, secondsLeft=0, selected=null, currentOptions=[];
const manuals=["FCOM","FCTM","OM-A","OM-B A320","OM-C"];
const bankStatus={"FCOM":"Imported technical question bank","FCTM":"300 manual-based questions","OM-A":"300 operator procedures questions","OM-B A320":"300 A320 operating questions","OM-C":"300 route and aerodrome questions"};
const $=id=>document.getElementById(id);
function shuffle(a){let x=[...a];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function show(id){["home","quiz","results","help"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
function stats(){let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');$("done").textContent=s.done;$("accuracy").textContent=s.done?Math.round(100*s.right/s.done)+"%":"—";}
function init(){
 fetch("questions.json").then(r=>r.json()).then(d=>{DATA=d;$("count").textContent=d.questions.length;$("reviewCount").textContent=d.reviewQuestions.length;renderTabs();renderBank();stats();});
 $("mode").addEventListener("change",()=>$("timerWrap").classList.toggle("hidden",$("mode").value!=="exam"));
 $("start").onclick=startSession;$("next").onclick=nextQuestion;$("quit").onclick=()=>finish(true);$("again").onclick=()=>{show("home");stats()};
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
 session=shuffle(pool).slice(0,n);idx=0;answers=[];started=Date.now();selected=null;
 let exam=$("mode").value==="exam";$("quizMode").textContent=exam?"TIMED EXAM":"PRACTICE";$("timer").classList.toggle("hidden",!exam);
 if(exam){secondsLeft=+$("minutes").value*60;updateTimer();timerId=setInterval(()=>{secondsLeft--;updateTimer();if(secondsLeft<=0)finish(false)},1000)}
 show("quiz");renderQuestion();
}
function updateTimer(){let m=Math.floor(secondsLeft/60),s=secondsLeft%60;$("timer").textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
function renderQuestion(){
 let q=session[idx], exam=$("mode").value==="exam";selected=null;
 $("counter").textContent=(idx+1)+" / "+session.length;$("bar").style.width=(idx/session.length*100)+"%";
 $("qsection").textContent=q.section;$("qid").textContent=q.id;$("qtext").textContent=q.question;
 currentOptions=shuffle(q.options.map((text,i)=>({text,correct:i===q.correctIndex,original:i})));
 $("choices").innerHTML="";$("feedback").className="hidden";$("feedback").textContent="";$("reference").classList.add("hidden");$("next").classList.add("hidden");
 currentOptions.forEach((o,i)=>{let b=document.createElement("button");b.className="choice";b.innerHTML=`<span class="letter">${"ABCD"[i]}</span><span>${esc(o.text)}</span>`;b.onclick=()=>choose(i,b);$("choices").appendChild(b)});
 $("next").textContent=idx===session.length-1?(exam?"FINISH EXAM →":"SEE RESULTS →"):"NEXT QUESTION →";
}
function choose(i,btn){
 if(selected!==null)return;selected=i;let q=session[idx],correct=currentOptions[i].correct,exam=$("mode").value==="exam";
 answers[idx]={question:q,selected:currentOptions[i].original,correct:q.correctIndex,wasCorrect:correct,shownOptions:currentOptions.map(x=>x.original)};
 [...$("choices").children].forEach((b,j)=>{b.disabled=true;if(currentOptions[j].correct)b.classList.add("correct");else if(j===i)b.classList.add("wrong")});
 if(!exam){
  $("feedback").className="feedback "+(correct?"good":"bad");$("feedback").textContent=correct?"Correct.":"Incorrect. The correct answer is highlighted.";
  $("reference").classList.remove("hidden");$("reference").innerHTML=`<strong>Manual reference</strong><p class="small">${esc(q.reference||q.source)} · ${esc(q.section)}</p>${q.manual==="FCOM"?`<p class="small"><strong>FCOM PDF page:</strong> ${esc(q.fcomPdfPage||"Not mapped")} · <strong>Match:</strong> ${q.referenceStatus==="candidate"?"Low-confidence candidate":"Automated match; verify"}</p>`:""}<p class="small">${esc(q.explanation||q.options[q.correctIndex])}</p><p class="small muted">Study aid only. Automated FCOM page matching is a locator, not an approved operational reference. Verify against the current controlled FCOM and operator SOP.</p>`;
  $("next").classList.remove("hidden");
 }else{$("next").classList.remove("hidden")}
}
function nextQuestion(){if(selected===null)return;if(idx<session.length-1){idx++;renderQuestion()}else finish(false)}
function finish(quit){
 if(timerId){clearInterval(timerId);timerId=null}
 let elapsed=Math.round((Date.now()-started)/1000),right=answers.filter(a=>a&&a.wasCorrect).length,answered=answers.filter(Boolean).length,score=answered?Math.round(right/answered*100):0;
 let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');s.done+=answered;s.right+=right;localStorage.setItem("a320stats",JSON.stringify(s));stats();
 $("score").textContent=score+"%";$("scoreline").textContent=quit?"Session ended early":`${answered} of ${session.length} questions answered`;
 $("right").textContent=right;$("wrong").textContent=answered-right;$("elapsed").textContent=Math.floor(elapsed/60)+"m "+elapsed%60+"s";
 $("reviewList").innerHTML=answers.map((a,i)=>{if(!a)return "";let q=a.question;return `<div class="panel" style="margin:9px 0"><div class="qtop"><strong>Question ${i+1}</strong><span class="pill">${a.wasCorrect?"CORRECT":"INCORRECT"}</span></div><p>${esc(q.question)}</p><p class="small muted">Correct answer: ${esc(q.options[q.correctIndex]||"Not available")}</p><p class="small muted">Source: ${esc(q.reference||q.source)} · ${esc(q.section)}</p><p class="small">${esc(q.explanation||"")}</p></div>`}).join("");
 show("results");
}
init();

if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
