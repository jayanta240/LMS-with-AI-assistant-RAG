"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getDepartments } from "@/lib/course-api";
import { getCurrentUser } from "@/lib/current-user";
import { Activity, ArrowRight, CheckCircle2, Clock3, FileUp, GraduationCap, Plus, RefreshCw, Search, ShieldCheck, UploadCloud, Workflow, X } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:8000");
const statusLabels: Record<string,string> = {
  submitted:"Requirement submitted", material_in_preparation:"Material in preparation",
  material_ready_for_review:"Department review pending", material_revision_requested:"Revision requested",
  department_material_approved:"Material approved", material_uploaded:"Deployment approval pending",
  department_deployment_approved:"Final approval pending", published:"Published"
};
const statusStyles: Record<string,string> = {
  published:"bg-emerald-50 text-emerald-700", material_revision_requested:"bg-rose-50 text-rose-700",
  department_material_approved:"bg-sky-50 text-sky-700", department_deployment_approved:"bg-violet-50 text-violet-700",
  material_uploaded:"bg-amber-50 text-amber-700"
};
type RequestItem = {id:number;title:string;status:string;priority:string;department:string;requested_by:string;requester_name?:string;created_at:string;updated_at:string;description?:string;objectives?:string;target_audience?:string;material_notes?:string;material_name?:string;department_review_note?:string;deployment_review_note?:string;history?:{action:string;note:string;actor:string;created_at:string}[]};
type Department = {id:number;department_name:string};
type Agent = {id:number;name:string;email:string;created_at?:string};
type AssistantUpload = {id:number;filename:string;visibility:"company"|"department";status:string;size_mb:number;created_at:string|null;department:string|null;uploaded_by:string};

export default function LearningDeliveryPage() {
  const current = getCurrentUser();
  const role = typeof window !== "undefined" ? localStorage.getItem("role") || current.role : current.role;
  const isLearningDeliveryAgent = role === "learning_delivery_agent" || role === "learning_delivery_head";
  const [requests,setRequests] = useState<RequestItem[]>([]);
  const [pendingUploads,setPendingUploads] = useState<AssistantUpload[]>([]);
  const [departments,setDepartments] = useState<Department[]>([]);
  const [agent,setAgent] = useState<Agent|null>(null);
  const [agentName,setAgentName] = useState("");
  const [agentEmail,setAgentEmail] = useState("");
  const [agentPassword,setAgentPassword] = useState("");
  const [selected,setSelected] = useState<RequestItem|null>(null);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [search,setSearch] = useState("");
  const [showCreate,setShowCreate] = useState(false);
  const [title,setTitle] = useState("");
  const [description,setDescription] = useState("");
  const [objectives,setObjectives] = useState("");
  const [targetAudience,setTargetAudience] = useState("");
  const [priority,setPriority] = useState("medium");
  const [departmentId,setDepartmentId] = useState("");
  const [materialNotes,setMaterialNotes] = useState("");
  const [uploadFile,setUploadFile] = useState<File|null>(null);

  const token = () => typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
  const headers = () => ({Authorization:`Bearer ${token()}`,"Content-Type":"application/json"});
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if(role==="employee") {
        const res=await fetch(API+"/api/learning-delivery/my-trainings",{headers:headers()});
        const data=await res.json();
        if(!res.ok) throw new Error(data?.detail || "Unable to load published training.");
        setRequests(Array.isArray(data)?data.map((item:any)=>({...item,status:"published",priority:"standard",requested_by:"Learning & Delivery"})):[]);
        return;
      }
      const res = await fetch(API+"/api/learning-delivery/overview",{headers:headers()});
      const data = await res.json();
      if(!res.ok) throw new Error(data?.detail || "Unable to load Learning & Delivery.");
      setRequests(Array.isArray(data.requests)?data.requests:[]);
      const approvalsRes = await fetch(API+"/api/assistant-uploads/pending",{headers:headers()});
      const approvalsData = await approvalsRes.json();
      if(!approvalsRes.ok) throw new Error(approvalsData?.detail || "Unable to load AI knowledge approvals.");
      setPendingUploads(Array.isArray(approvalsData)?approvalsData:[]);
      if(role==="company_admin") {
        const [deptData,agentRes] = await Promise.all([
          getDepartments(current.companyId),
          fetch(API+"/api/learning-delivery/agent",{headers:headers()})
        ]);
        const agentData = await agentRes.json();
        if(!agentRes.ok) throw new Error(agentData?.detail || "Unable to load the Learning & Delivery Agent account.");
        setDepartments(Array.isArray(deptData)?deptData:[]);
        setAgent(agentData || null);
      }
      if(role==="department_head") {
        const deptData = await getDepartments(current.companyId);
        setDepartments(Array.isArray(deptData)?deptData:[]);
      }
    } catch(e:any) { setError(e.message || "Unable to load data."); }
    finally { setLoading(false); }
  },[role,current.companyId]);
  useEffect(()=>{void load();},[load]);

  const counts = useMemo(()=>requests.reduce((a,r)=>{a[r.status]=(a[r.status]||0)+1;return a;},{} as Record<string,number>),[requests]);
  const filtered = requests.filter(r=>[r.title,r.department,r.requested_by,statusLabels[r.status]||r.status].join(" ").toLowerCase().includes(search.toLowerCase()));
  const openDetail = async (id:number) => {
    try { const res=await fetch(API+`/api/learning-delivery/requests/${id}`,{headers:headers()}); const data=await res.json(); if(!res.ok) throw new Error(data?.detail||"Unable to open requirement."); setSelected(data); setMaterialNotes(data.material_notes||""); setUploadFile(null); }
    catch(e:any){setError(e.message);}
  };
  const viewAssistantUpload = async (id:number) => {
    setError("");
    const previewWindow = window.open("about:blank", "_blank");
    if (!previewWindow) { setError("Please allow pop-ups to view uploaded material."); return; }
    try {
      const res = await fetch(API+`/api/assistant-uploads/${id}/file`, {headers:{Authorization:`Bearer ${token()}`}});
      if (!res.ok) { const data=await res.json(); throw new Error(data?.detail || "Unable to open uploaded material."); }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      previewWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch(e:any) { previewWindow.close(); setError(e.message || "Unable to open uploaded material."); }
  };
  const decideAssistantUpload = async (id:number, decision:"approve"|"reject") => {
    let note = "";
    if (decision === "reject") {
      const reason = window.prompt("Please enter the reason for rejecting this material:");
      if (reason === null) return;
      note = reason.trim();
      if (!note) { setError("A rejection reason is required."); return; }
    }
    setSaving(true);setError("");setSuccess("");
    try {
      const res=await fetch(API+`/api/assistant-uploads/${id}/decision`,{method:"POST",headers:headers(),body:JSON.stringify({decision,note})});
      const data=await res.json();
      if(!res.ok) throw new Error(data?.detail || "Could not update AI knowledge approval.");
      setSuccess(decision==="approve" ? (data.status==="pending_learning_delivery" ? "Department approval recorded. Sent to Learning & Delivery for final approval." : "Approved content has been added to the AI knowledge base.") : "Upload rejected.");
      await load();
    } catch(e:any) { setError(e.message || "Approval action failed."); }
    finally { setSaving(false); }
  };
  const submitRequirement = async () => {
    setSaving(true);setError("");setSuccess("");
    try {
      const res=await fetch(API+"/api/learning-delivery/requests",{method:"POST",headers:headers(),body:JSON.stringify({department_id:Number(departmentId),title,description,objectives,priority,target_audience:targetAudience})});
      const data=await res.json();if(!res.ok)throw new Error(data?.detail||"Could not submit requirement.");
      setShowCreate(false);setTitle("");setDescription("");setObjectives("");setTargetAudience("");setDepartmentId("");setSuccess("Training requirement submitted.");await load();
    }catch(e:any){setError(e.message);}finally{setSaving(false);}
  };
  const prepareMaterial = async () => {
    if(!selected)return;setSaving(true);setError("");
    try{const res=await fetch(API+`/api/learning-delivery/requests/${selected.id}/material-notes`,{method:"POST",headers:headers(),body:JSON.stringify({material_notes:materialNotes})});const data=await res.json();if(!res.ok)throw new Error(data?.detail||"Unable to save material.");setSuccess("Material sent to the Department Head for review.");await load();await openDetail(selected.id);}
    catch(e:any){setError(e.message);}finally{setSaving(false);}
  };
  const uploadMaterial = async () => {
    if(!selected||!uploadFile)return;setSaving(true);setError("");
    try{const form=new FormData();form.append("file",uploadFile);const res=await fetch(API+`/api/learning-delivery/requests/${selected.id}/material`,{method:"POST",headers:{Authorization:`Bearer ${token()}`},body:form});const data=await res.json();if(!res.ok)throw new Error(data?.detail||"Upload failed.");setSuccess("Training material uploaded.");await load();await openDetail(selected.id);}
    catch(e:any){setError(e.message);}finally{setSaving(false);}
  };
  const decide = async (decision:"approve"|"reject"|"request_revision",stageNote:string) => {
    if(!selected)return;setSaving(true);setError("");
    try{const res=await fetch(API+`/api/learning-delivery/requests/${selected.id}/decision`,{method:"POST",headers:headers(),body:JSON.stringify({decision,note:stageNote})});const data=await res.json();if(!res.ok)throw new Error(data?.detail||"Approval action failed.");setSuccess("Workflow updated successfully.");await load();await openDetail(selected.id);}
    catch(e:any){setError(e.message);}finally{setSaving(false);}
  };
  const createAgent = async () => {
    setSaving(true);setError("");setSuccess("");
    try {
      const res=await fetch(API+"/api/learning-delivery/agent",{method:"POST",headers:headers(),body:JSON.stringify({name:agentName,email:agentEmail,password:agentPassword})});
      const data=await res.json();
      if(!res.ok) throw new Error(data?.detail||"Could not create the Learning & Delivery Agent account.");
      setAgent({id:data.user_id,name:data.name,email:data.email});
      setAgentName("");setAgentEmail("");setAgentPassword("");
      setSuccess("Learning & Delivery Agent account created. Share the login credentials securely with the agent.");
    } catch(e:any) { setError(e.message); }
    finally { setSaving(false); }
  };
  const downloadEmployeeMaterial = async (id:number, filename:string) => {
    const res=await fetch(API+`/api/learning-delivery/my-trainings/${id}/material`,{headers:{Authorization:`Bearer ${token()}`}});
    if(!res.ok){const d=await res.json();setError(d?.detail||"Download failed.");return;}
    const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename||"training-material";a.click();URL.revokeObjectURL(url);
  };
  const downloadMaterial = async () => {
    if(!selected)return;const res=await fetch(API+`/api/learning-delivery/requests/${selected.id}/material`,{headers:{Authorization:`Bearer ${token()}`}});if(!res.ok){const d=await res.json();setError(d?.detail||"Download failed.");return;}const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=selected.material_name||"training-material";a.click();URL.revokeObjectURL(url);
  };
  const canCreate = role==="department_head";
  const canPrepare = isLearningDeliveryAgent && selected && ["submitted","material_in_preparation","material_revision_requested"].includes(selected.status);
  const canUpload = role==="company_admin" && selected?.status==="department_material_approved";
  const canDeptReview = role==="department_head" && selected && ["material_ready_for_review","material_uploaded"].includes(selected.status);
  const canFinalApprove = isLearningDeliveryAgent && selected?.status==="department_deployment_approved";

  return <DashboardLayout>
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-600"><Workflow size={16}/> Learning Operations</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Learning &amp; Delivery</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">Coordinate training needs, material review and controlled deployment across your organization.</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16}/> Refresh</button>
          {canCreate&&<button onClick={()=>setShowCreate(true)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"><Plus size={17}/> New training requirement</button>}
        </div>
      </div>
      {error&&<div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {success&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
      {role!=="employee"&&<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-indigo-600"/><h2 className="font-semibold text-slate-900">AI Assistant knowledge approvals</h2></div><p className="mt-1 text-sm text-slate-500">Company and Department uploads stay out of the AI knowledge base until the required approvals are complete.</p></div>
        {pendingUploads.length===0?<div className="px-5 py-8 text-center text-sm text-slate-500">No AI knowledge uploads are waiting for your approval.</div>:<div className="divide-y divide-slate-100">{pendingUploads.map(item=><div key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-900">{item.filename}</span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">{item.status==="pending_department"?"Department Head review":"Learning & Delivery review"}</span></div><p className="mt-1 text-xs text-slate-500">{item.visibility==="company"?"Company-wide":item.department||"Department"} · Uploaded by {item.uploaded_by} · {item.size_mb} MB</p></div>
          <div className="flex shrink-0 flex-wrap gap-2"><button disabled={saving} onClick={()=>void viewAssistantUpload(item.id)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">View</button>{((role==="department_head"&&item.status==="pending_department")||(isLearningDeliveryAgent&&item.status==="pending_learning_delivery"))&&<><button disabled={saving} onClick={()=>void decideAssistantUpload(item.id,"reject")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50">Reject</button><button disabled={saving} onClick={()=>void decideAssistantUpload(item.id,"approve")} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Approve</button></>}</div></div>)}</div>}
      </section>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[["All requirements",requests.length,Activity],["In preparation", (counts.submitted||0)+(counts.material_in_preparation||0)+(counts.material_revision_requested||0),Clock3],["Awaiting approvals",(counts.material_ready_for_review||0)+(counts.material_uploaded||0)+(counts.department_deployment_approved||0),ShieldCheck],["Published",counts.published||0,CheckCircle2]].map(([label,value,Icon]:any)=><div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><Icon size={18}/></span></div><div className="mt-3 text-3xl font-bold text-slate-900">{value}</div></div>)}
      </div>
      {role==="company_admin"&&<section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><ShieldCheck size={20}/></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-slate-900">Learning &amp; Delivery Agent Account</h2>
            <p className="mt-1 text-sm text-slate-500">Create a separate account for the person responsible for preparing learning material and approving deployments. This does not change any employee account.</p>
            {agent ? <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-sm font-semibold text-emerald-800">Agent account is active</p>
              <p className="mt-1 text-sm text-slate-700">{agent.name} · {agent.email}</p>
              <p className="mt-1 text-xs text-slate-500">This company already has a Learning &amp; Delivery Agent account.</p>
            </div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">Agent name<input value={agentName} onChange={e=>setAgentName(e.target.value)} placeholder="Full name" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"/></label>
              <label className="text-sm font-medium text-slate-700">Login email<input type="email" value={agentEmail} onChange={e=>setAgentEmail(e.target.value)} placeholder="agent@company.com" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"/></label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Temporary password<input type="password" value={agentPassword} onChange={e=>setAgentPassword(e.target.value)} minLength={8} placeholder="At least 8 characters" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"/></label>
              <div className="sm:col-span-2"><button disabled={saving||agentName.trim().length<2||!agentEmail.includes("@")||agentPassword.length<8} onClick={()=>void createAgent()} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Creating account...":"Create Learning & Delivery Agent"}</button></div>
            </div>}
          </div>
        </div>
      </section>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">{role==="employee"?"Available training":"Training requirements"}</h2><p className="mt-1 text-sm text-slate-500">{role==="employee"?"Only training approved for deployment is available to you. Select an item to access the material.":"Track each request through review and deployment approval."}</p></div><div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search requirements..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"/></div></div>
        {loading?<div className="space-y-3 p-6">{[1,2,3].map(i=><div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100"/>)}</div>:filtered.length===0?<div className="px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><GraduationCap/></div><h3 className="mt-4 font-semibold text-slate-900">No training requirements yet</h3><p className="mt-1 text-sm text-slate-500">{canCreate?"Submit a department training need to start the workflow.":"New requirements will appear here when submitted."}</p></div>:<div className="divide-y divide-slate-100">{filtered.map(r=><button key={r.id} onClick={()=>role==="employee"?void downloadEmployeeMaterial(r.id,r.material_name||"training-material"):void openDetail(r.id)} className="flex w-full flex-col gap-3 px-5 py-4 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-900">{r.title}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[r.status]||"bg-slate-100 text-slate-600"}`}>{statusLabels[r.status]||r.status}</span></div><p className="mt-1 text-sm text-slate-500">{r.department} · Requested by {r.requested_by}</p></div><div className="flex items-center gap-3"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{role==="employee"?"Open material":r.priority+" priority"}</span>{role==="employee"?<FileUp size={17} className="text-indigo-600"/>:<ArrowRight size={17} className="text-slate-400"/>}</div></button>)}</div>}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-900">Approval journey</h2><div className="mt-5 grid gap-4 md:grid-cols-4">{[["01","Requirement","Department Head submits the training need."],["02","Material review","Learning & Delivery prepares; Department Head reviews."],["03","Material upload","Company Admin uploads the approved material."],["04","Deployment approval","Department Head and Learning & Delivery Head approve in sequence."]].map(([n,t,d],i)=><div key={n} className="relative rounded-xl bg-slate-50 p-4"><div className="text-xs font-bold tracking-wider text-indigo-600">STEP {n}</div><h3 className="mt-2 text-sm font-semibold text-slate-900">{t}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{d}</p>{i<3&&<ArrowRight className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-slate-300 md:block" size={18}/>}</div>)}</div></section>
    </div>

    {showCreate&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"><div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="text-lg font-bold text-slate-900">Submit training requirement</h2><p className="mt-1 text-sm text-slate-500">Describe the capability or training need for your department.</p></div><button onClick={()=>setShowCreate(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X/></button></div><div className="grid gap-4 p-5"><label className="text-sm font-medium text-slate-700">Department<select value={departmentId} onChange={e=>setDepartmentId(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5">{departments.filter(d=>!current.departmentId||d.id===current.departmentId).map(d=><option key={d.id} value={d.id}>{d.department_name}</option>)}</select></label><label className="text-sm font-medium text-slate-700">Training title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Advanced workplace safety training" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-slate-700">Business need / description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={4} placeholder="Explain the business requirement and the skills gap..." className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-slate-700">Expected learning outcomes<textarea value={objectives} onChange={e=>setObjectives(e.target.value)} rows={2} placeholder="What should employees be able to do after training?" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Priority<select value={priority} onChange={e=>setPriority(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label className="text-sm font-medium text-slate-700">Target audience<input value={targetAudience} onChange={e=>setTargetAudience(e.target.value)} placeholder="e.g. New joiners, all managers" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label></div><button disabled={saving||!departmentId||title.trim().length<3||description.trim().length<5} onClick={()=>void submitRequirement()} className="mt-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving?"Submitting...":"Submit requirement"}</button></div></div></div>}

    {selected&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"><div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-start justify-between border-b border-slate-100 p-5"><div><div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Requirement LD-{String(selected.id).padStart(4,"0")}</div><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.title}</h2><p className="mt-1 text-sm text-slate-500">{selected.department} · {statusLabels[selected.status]||selected.status}</p></div><button onClick={()=>setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X/></button></div><div className="space-y-5 p-5"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Requested by</div><div className="mt-1 text-sm font-semibold text-slate-800">{selected.requester_name}</div></div><div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Priority</div><div className="mt-1 text-sm font-semibold capitalize text-slate-800">{selected.priority}</div></div></div><div><h3 className="text-sm font-semibold text-slate-900">Business need</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selected.description}</p></div>{selected.objectives&&<div><h3 className="text-sm font-semibold text-slate-900">Expected outcomes</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{selected.objectives}</p></div>}{selected.target_audience&&<div><h3 className="text-sm font-semibold text-slate-900">Target audience</h3><p className="mt-1 text-sm text-slate-600">{selected.target_audience}</p></div>}
      {canPrepare&&<div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4"><h3 className="font-semibold text-slate-900">Prepare training material</h3><p className="mt-1 text-xs text-slate-500">Add the learning plan, proposed modules and material outline for Department Head review.</p><textarea value={materialNotes} onChange={e=>setMaterialNotes(e.target.value)} rows={5} className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm" placeholder="Training plan, module outline, duration, delivery approach..."/><button disabled={saving||!materialNotes.trim()} onClick={()=>void prepareMaterial()} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Saving...":"Send for Department Head review"}</button></div>}
      {selected.material_notes&&<div><h3 className="text-sm font-semibold text-slate-900">Prepared material / learning plan</h3><p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{selected.material_notes}</p></div>}
      {canUpload&&<div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4"><h3 className="font-semibold text-slate-900">Upload approved training material</h3><p className="mt-1 text-xs text-slate-500">Department Head has approved the material. Upload the final file for deployment approvals.</p><label className="mt-3 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-sky-200 bg-white p-5 text-center"><UploadCloud className="text-sky-600"/><span className="mt-2 text-sm font-semibold text-slate-700">{uploadFile?uploadFile.name:"Choose PDF, PowerPoint, Word or SCORM ZIP"}</span><span className="mt-1 text-xs text-slate-400">Maximum file size: 100 MB</span><input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.zip" onChange={e=>setUploadFile(e.target.files?.[0]||null)} className="hidden"/></label><button disabled={saving||!uploadFile} onClick={()=>void uploadMaterial()} className="mt-3 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Uploading...":"Upload final material"}</button></div>}
      {selected.material_name&&<button onClick={()=>void downloadMaterial()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"><FileUp size={16}/> Download {selected.material_name}</button>}
      {canDeptReview&&<DecisionPanel title={selected.status==="material_uploaded"?"Department Head deployment approval":"Department Head material review"} saving={saving} onDecision={decide} allowRevision={selected.status==="material_ready_for_review"}/>}
      {canFinalApprove&&<DecisionPanel title="Final deployment approval" saving={saving} onDecision={decide} finalOnly/>}
      <div><h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Activity size={16}/> Workflow history</h3><div className="mt-3 space-y-3">{(selected.history||[]).map((h,i)=><div key={i} className="flex gap-3"><div className="mt-1 h-2 w-2 rounded-full bg-indigo-500"/><div className="min-w-0 flex-1"><div className="text-sm font-medium text-slate-800">{h.action.replaceAll("_"," ")}</div><p className="text-xs text-slate-500">{h.actor} · {h.created_at?new Date(h.created_at).toLocaleString():""}</p>{h.note&&<p className="mt-1 text-sm text-slate-600">{h.note}</p>}</div></div>)}</div></div>
    </div></div></div>}
  </DashboardLayout>;
}

function DecisionPanel({title,saving,onDecision,allowRevision=false,finalOnly=false}:{title:string;saving:boolean;onDecision:(decision:"approve"|"reject"|"request_revision",note:string)=>void;allowRevision?:boolean;finalOnly?:boolean}) {
  const [note,setNote]=useState("");
  return <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4"><h3 className="font-semibold text-slate-900">{title}</h3><textarea value={note} onChange={e=>setNote(e.target.value)} rows={2} placeholder="Add an approval note or feedback (optional)..." className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"/><div className="mt-3 flex flex-wrap gap-2"><button disabled={saving} onClick={()=>onDecision("approve",note)} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?"Saving...":finalOnly?"Approve final deployment":"Approve"}</button>{allowRevision&&<button disabled={saving} onClick={()=>onDecision("request_revision",note)} className="rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-800">Request revision</button>}</div></div>;
}
