let DATA=null, manual="FCOM", session=[], idx=0, answers=[], flags=[], pendingSelections=[], optionOrders=[], started=0, timerId=null, secondsLeft=0, currentOptions=[];
const manuals=["FCOM","FCTM","OM-A","OM-B A320","OM-C"];
const $=id=>document.getElementById(id);
function shuffle(a){let x=[...a];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function show(id){["home","quiz","results","help"].forEach(x=>$(x).classList.toggle("hidden",x!==id));}
function stats(){let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');$("done").textContent=s.done;$("accuracy").textContent=s.done?Math.round(100*s.right/s.done)+"%":"—";}
function init(){
 fetch("questions.json").then(r=>r.json()).then(d=>{DATA=d;$("count").textContent=d.questions.length;$("reviewCount").textContent=d.reviewQuestions.length;renderTabs();renderBank();stats();});
 $("mode").addEventListener("change",()=>$("timerWrap").classList.toggle("hidden",$("mode").value!=="exam"));
 $("start").onclick=startSession;$("prevQuestion").onclick=()=>goToQuestion(idx-1);$("nextQuestion").onclick=()=>goToQuestion(idx+1);$("flagQuestion").onclick=toggleFlag;$("quit").onclick=()=>finish(true);$("again").onclick=()=>{show("home");stats()};
 $("moreInfo").onclick=toggleMoreInfo;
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
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function startSession(){
 let pool=DATA.questions.filter(q=>q.manual===manual&&($("section").value==="all"||q.section===$("section").value));if(!pool.length)return;
 let n=$("amount").value==="all"?pool.length:Math.min(+$("amount").value,pool.length);
 session=shuffle(pool).slice(0,n);idx=0;answers=Array(session.length).fill(null);flags=Array(session.length).fill(false);pendingSelections=Array(session.length).fill(null);optionOrders=Array(session.length).fill(null);currentOptions=[];started=Date.now();
 let exam=$("mode").value==="exam";$("quizMode").textContent=exam?"TIMED EXAM":"PRACTICE";$("timer").classList.toggle("hidden",!exam);
 $("questionNavigator").classList.toggle("hidden",exam);$("flagQuestion").classList.toggle("hidden",exam);
 if(timerId){clearInterval(timerId);timerId=null}if(exam){secondsLeft=+$("minutes").value*60;updateTimer();timerId=setInterval(()=>{secondsLeft--;updateTimer();if(secondsLeft<=0)finish(false)},1000)}
 show("quiz");renderQuestion();
}
function updateTimer(){let m=Math.floor(secondsLeft/60),s=secondsLeft%60;$("timer").textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
function renderQuestion(){
 let q=session[idx],exam=$("mode").value==="exam",prior=answers[idx];
 $("counter").textContent=(idx+1)+" / "+session.length;$("bar").style.width=((idx+1)/session.length*100)+"%";
 $("qsection").textContent=q.section;$("qid").textContent=q.id;$("qtext").textContent=q.question;
 if(prior&&prior.shownOptions)currentOptions=prior.shownOptions.map(original=>({text:q.options[original],correct:original===q.correctIndex,original}));
 else {if(!optionOrders[idx])optionOrders[idx]=shuffle(q.options.map((text,i)=>i));currentOptions=optionOrders[idx].map(original=>({text:q.options[original],correct:original===q.correctIndex,original}));}
 $("choices").innerHTML="";$("feedback").className="hidden";$("feedback").textContent="";$("moreInfo").classList.add("hidden");$("moreInfoPanel").classList.add("hidden");$("moreInfoPanel").innerHTML="";
 currentOptions.forEach((o,i)=>{let b=document.createElement("button");b.type="button";b.className="choice";b.innerHTML=`<span class="letter">${"ABCD"[i]}</span><span>${esc(o.text)}</span>`;b.onclick=()=>tapChoice(i);if(prior){b.disabled=true;if(o.correct)b.classList.add("correct");else if(i===prior.selectedOptionIndex)b.classList.add("wrong")}else if(pendingSelections[idx]===i){b.classList.add("pending")}$("choices").appendChild(b)});
 if(prior&&!exam){showPracticeFeedback(q,prior);$("moreInfo").classList.remove("hidden")}
 $("prevQuestion").disabled=idx===0;$("nextQuestion").disabled=idx===session.length-1;
 $("flagQuestion").textContent=flags[idx]?"⚑ Flagged — tap to unflag":"⚑ Flag question";$("flagQuestion").classList.toggle("flagged",!!flags[idx]);renderQuestionSquares();
}
function tapChoice(i){
 if(answers[idx])return;
 if(pendingSelections[idx]===i){confirmChoice(i);return;}
 pendingSelections[idx]=i;
 [...$("choices").children].forEach((b,j)=>b.classList.toggle("pending",j===i));
}
function confirmChoice(i){
 let q=session[idx],correct=currentOptions[i].correct,exam=$("mode").value==="exam";
 answers[idx]={question:q,selectedOptionIndex:i,selected:currentOptions[i].original,correct:q.correctIndex,wasCorrect:correct,shownOptions:currentOptions.map(x=>x.original)};
 pendingSelections[idx]=null;
 [...$("choices").children].forEach((b,j)=>{b.disabled=true;b.classList.remove("pending");if(currentOptions[j].correct)b.classList.add("correct");else if(j===i)b.classList.add("wrong")});
 if(!exam){showPracticeFeedback(q,answers[idx]);$("moreInfo").classList.remove("hidden")}
 renderQuestionSquares();
}
function showPracticeFeedback(q,a){$("feedback").className="feedback "+(a.wasCorrect?"good":"bad");$("feedback").textContent=a.wasCorrect?"Correct.":"Incorrect. The correct answer is highlighted."}
function sourceDetails(q){
 if(q.manual==="OM-A"||q.manual==="OM-B A320"){
  let excerpt=String(q.manualExcerpt||"").trim();
  let status=String(q.referenceStatus||"");
  let html=`<strong>Verbatim manual excerpt</strong><p class="small muted">${esc(q.reference||q.source||"Reference not recorded")}</p>`;
  if(status.includes("not-found-in-supplied-revision")){html+=`<p class="small muted"><strong>Reference note:</strong> The exact subsection cited by the study correction was not found in the supplied manual revision. The excerpt below is the corresponding parent or nearest current provision; verify the original question reference before relying on it.</p>`;} if(status.includes("answer-key-reference-mismatch")){html+=`<p class="small muted"><strong>Answer-key note:</strong> The answer supplied in the non-official correction key could not be located in this cited subsection. Verify the answer and reference against the current controlled manual.</p>`;}
  if(excerpt) html+=`<pre class="manual-excerpt">${esc(excerpt)}</pre>`;
  else html+=`<p class="small">No verbatim excerpt was mapped for this question. Check the cited section in the controlled manual.</p>`;
  return html;
 }
 let explanation=String(q.explanation||"");let sourceNote="";let marker="Source note:";let pos=explanation.indexOf(marker);if(pos>=0)sourceNote=explanation.slice(pos+marker.length).trim();let heading="";let hm=explanation.match(/Relevant page heading:\s*([^.]*)/i);if(hm)heading=hm[1].trim();let brief=sourceNote||explanation.replace(/^FCOM cross-reference locator[^.]*\.\s*/i,"").trim();let excerpt=brief.split(/\s+/).slice(0,25).join(" ");let html=`<strong>Reference manual</strong><p class="small">${esc(q.reference||q.source||"Reference not recorded")}</p>`;if(q.manual==="FCOM"){html+=`<p class="small"><strong>FCOM section:</strong> ${esc(q.fcomSectionCode||"Not mapped")} · <strong>PDF page:</strong> ${esc(q.fcomPdfPage??"Not mapped")}</p><p class="small"><strong>Relevant heading:</strong> ${esc(heading||q.section)}</p>`;if(excerpt)html+=`<p class="small"><strong>Short FCOM context:</strong> ${esc(excerpt)}${brief.split(/\s+/).length>25?"…":""}</p>`;html+=`<p class="small muted">The page match is automated and may be approximate. Use the section code and page locator to verify the current controlled FCOM. This study aid provides a concise context note, not a verbatim reproduction of the manual.</p>`;}else if(brief)html+=`<p class="small">${esc(brief)}</p>`;if(q.source)html+=`<p class="small muted"><strong>Question source:</strong> ${esc(q.source)}</p>`;return html;
}
function toggleMoreInfo(){let panel=$("moreInfoPanel");if(panel.classList.contains("hidden")){panel.innerHTML=sourceDetails(session[idx]);panel.classList.remove("hidden");$("moreInfo").textContent="Hide info"}else{panel.classList.add("hidden");$("moreInfo").textContent="More info"}}
function goToQuestion(target){if(target<0||target>=session.length)return;idx=target;currentOptions=[];renderQuestion()}
function toggleFlag(){if($("mode").value==="exam")return;flags[idx]=!flags[idx];$("flagQuestion").textContent=flags[idx]?"⚑ Flagged — tap to unflag":"⚑ Flag question";$("flagQuestion").classList.toggle("flagged",!!flags[idx]);renderQuestionSquares()}
function renderQuestionSquares(){
 if($("mode").value!=="practice")return;$("questionSquares").innerHTML="";
 session.forEach((q,i)=>{let a=answers[i],b=document.createElement("button");b.type="button";b.className="q-square";if(a)b.classList.add(a.wasCorrect?"correct":"incorrect");if(flags[i])b.classList.add("flagged");if(i===idx)b.classList.add("current");b.textContent=String(i+1);b.setAttribute("aria-label",`Question ${i+1}${flags[i]?", flagged":""}${a?(a.wasCorrect?", correct":", incorrect"):", unanswered"}`);b.onclick=()=>goToQuestion(i);$("questionSquares").appendChild(b)});
}
function finish(quit){
 if(timerId){clearInterval(timerId);timerId=null}
 let elapsed=Math.round((Date.now()-started)/1000),right=answers.filter(a=>a&&a.wasCorrect).length,answered=answers.filter(Boolean).length,score=answered?Math.round(right/answered*100):0;
 let s=JSON.parse(localStorage.getItem("a320stats")||'{"done":0,"right":0}');s.done+=answered;s.right+=right;localStorage.setItem("a320stats",JSON.stringify(s));stats();
 $("score").textContent=score+"%";$("scoreline").textContent=quit?"Session ended early":`${answered} of ${session.length} questions answered`;
 $("right").textContent=right;$("wrong").textContent=answered-right;$("elapsed").textContent=Math.floor(elapsed/60)+"m "+elapsed%60+"s";
 $("reviewList").innerHTML=session.map((q,i)=>{let a=answers[i],correctText=q.options[q.correctIndex]||"Not available",status=!a?"UNANSWERED":a.wasCorrect?"CORRECT":"INCORRECT",userText=a?q.options[a.selected]:"No answer selected";return `<div class="panel review-card"><div class="qtop"><strong>Question ${i+1}</strong><span class="review-status ${a?(a.wasCorrect?"correct":"incorrect"):"unanswered"}">${status}</span></div><p><strong>${esc(q.question)}</strong></p><p class="small"><strong>Your answer:</strong> ${esc(userText)}</p><p class="small"><strong>Correct answer:</strong> ${esc(correctText)}</p><p class="small muted"><strong>Source:</strong> ${esc(q.reference||q.source)} · ${esc(q.section)}</p><button type="button" class="secondary review-more" data-index="${i}">More info</button><div class="ref hidden review-info" id="reviewInfo${i}"></div>${flags[i]?'<p class="small">⚑ Flagged during practice</p>':""}</div>`}).join("");
 document.querySelectorAll(".review-more").forEach(b=>b.onclick=()=>{let i=+b.dataset.index,p=$("reviewInfo"+i);if(p.classList.contains("hidden")){p.innerHTML=sourceDetails(session[i]);p.classList.remove("hidden");b.textContent="Hide info"}else{p.classList.add("hidden");b.textContent="More info"}});
 show("results");
}
init();
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
