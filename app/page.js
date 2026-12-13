 "use client";

import { useMemo, useState } from "react";
import { Upload, FileText, Trash2, GitCompareArrows, Combine, Download, ShieldCheck, X, CheckCircle2, Users, AlertCircle, RotateCcw } from "lucide-react";
import { processContacts, getContactName, getPhones } from "@/lib/vcf";

const modes = [
  { id: "clean", title: "Nettoyer un fichier", desc: "Supprimer les doublons d'un seul VCF.", icon: Trash2 },
  { id: "compare", title: "Comparer deux fichiers", desc: "Garder du deuxième fichier les contacts absents du premier.", icon: GitCompareArrows },
  { id: "merge", title: "Fusionner des fichiers", desc: "Réunir plusieurs fichiers sans doublons.", icon: Combine }
];

export default function Home() {
  const [mode, setMode] = useState("clean");
  const [files, setFiles] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const required = mode === "compare" ? 2 : 1;
  const canProcess = files.length >= required && (mode !== "compare" || files.length === 2);

  function resetResult() { setResult(null); setError(""); }

  async function addFiles(list, slotIndex = 0) {
    resetResult();
    const selected = Array.from(list || []).filter(file => /\.vcf$/i.test(file.name));
    if (!selected.length) { setError("Sélectionne au moins un fichier .vcf valide."); return; }
    const next = mode === "clean" ? selected.slice(0, 1) : mode === "compare" ? selected.slice(0, 2) : selected;
    try {
      const loaded = await Promise.all(next.map(async file => ({ name: file.name, size: file.size, content: await file.text() })));
      if (loaded.some(file => !file.content.trim())) { setError("Un des fichiers sélectionnés est vide."); return; }
      if (mode === "compare") {
        setFiles(previous => {
          const updated = [...previous];
          updated[slotIndex] = loaded[0];
          return updated.filter(Boolean).slice(0, 2);
        });
      } else if (mode === "merge") {
        setFiles(previous => [...previous, ...loaded]);
      } else {
        setFiles(loaded.slice(0, 1));
      }
      setError("");
    } catch { setError("Impossible de lire un des fichiers sélectionnés."); }
  }

  function removeFile(index) { setFiles(current => current.filter((_, i) => i !== index)); resetResult(); }

  function changeMode(id) {
    setMode(id);
    setFiles([]);
    resetResult();
  }

  function runProcess() {
    if (!canProcess) return;
    setBusy(true);
    setError("");
    try {
      const processed = processContacts(files, mode);
      if (!processed.total) { setError("Aucun contact vCard valide n'a été trouvé dans les fichiers."); setResult(null); }
      else setResult(processed);
    } catch { setError("Une erreur est survenue pendant le traitement des fichiers."); }
    finally { setBusy(false); }
  }

  function download() {
    if (!result?.contacts?.length) return;
    const blob = new Blob([result.contacts.join("\r\n")], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = mode === "compare" ? "nouveaux-contacts.vcf" : mode === "merge" ? "contacts-fusionnes.vcf" : "contacts-nettoyes.vcf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const preview = useMemo(() => result?.contacts.slice(0, 8).map((card, i) => ({
    id: i, name: getContactName(card), phones: getPhones(card)
  })) || [], [result]);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Users size={20}/></span><span>vcf<span className="brand-light">cleaner</span></span></a>
        <span className="private-note"><ShieldCheck size={15}/> Traitement 100% local</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="pulse"/> OUTIL GRATUIT · SANS INSCRIPTION</div>
        <h1>Vos contacts, <span>en ordre.</span></h1>
        <p>Nettoyez, comparez et fusionnez vos fichiers VCF en quelques secondes. Simplement, sans envoyer vos contacts sur un serveur.</p>
      </section>

      <section className="workspace">
        <div className="section-head"><div><span className="step">01</span><h2>Choisir une opération</h2></div></div>
        <div className="mode-grid">
          {modes.map(({id,title,desc,icon:Icon}) => (
            <button key={id} className={`mode-card ${mode === id ? "selected" : ""}`} onClick={() => changeMode(id)} type="button">
              <span className="mode-icon"><Icon size={19}/></span>
              <span className="mode-title">{title}</span><span className="mode-desc">{desc}</span>
              <span className="radio-dot">{mode === id && <span/>}</span>
            </button>
          ))}
        </div>

        <div className="section-head upload-head"><div><span className="step">02</span><h2>Importer les fichiers</h2></div><span className="muted">{mode === "compare" ? "2 fichiers requis" : mode === "merge" ? "1 fichier minimum" : "1 fichier requis"}</span></div>
        <div className="upload-grid">
          {(mode === "compare" ? ["Fichier de référence", "Nouveau fichier à comparer"] : mode === "clean" ? ["Fichier à nettoyer"] : ["Fichiers à fusionner"]).map((label, i) => {
            const current = mode === "merge" ? files : files[i] ? [files[i]] : [];
            return (
              <div className="upload-slot" key={label}>
                <div className="slot-label">{label}</div>
                {mode === "merge" ? (
                  <div className="dropzone">
                    <Upload size={21}/><strong>Ajouter des fichiers VCF</strong><span>Tu peux en sélectionner plusieurs</span>
                    <input type="file" accept=".vcf,text/vcard" multiple onChange={e => addFiles(e.target.files, i)}/>
                  </div>
                ) : files[i] ? (
                  <div className="file-item"><span className="file-icon"><FileText size={20}/></span><span className="file-info"><strong>{files[i].name}</strong><small>{(files[i].size/1024).toFixed(1)} Ko</small></span><button className="remove" onClick={() => removeFile(i)} aria-label="Retirer le fichier"><X size={17}/></button></div>
                ) : (
                  <div className="dropzone">
                    <Upload size={21}/><strong>Choisir un fichier VCF</strong><span>Format .vcf uniquement</span>
                    <input type="file" accept=".vcf,text/vcard" onChange={e => addFiles(e.target.files, i)}/>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {mode === "merge" && files.length > 0 && <div className="file-list">{files.map((file,i)=><div className="file-item compact" key={`${file.name}-${i}`}><span className="file-icon"><FileText size={17}/></span><span className="file-info"><strong>{file.name}</strong><small>{(file.size/1024).toFixed(1)} Ko</small></span><button className="remove" onClick={()=>removeFile(i)} aria-label="Retirer le fichier"><X size={16}/></button></div>)}</div>}

        {error && <div className="error"><AlertCircle size={17}/>{error}</div>}
        <button className="process-btn" disabled={!canProcess || busy} onClick={runProcess} type="button">
          {busy ? "Traitement..." : "Lancer le traitement"} <span>→</span>
        </button>
        <p className="privacy"><ShieldCheck size={14}/> Tes fichiers restent sur ton appareil. Aucun upload n'est effectué.</p>
      </section>

      {result && <section className="results">
        <div className="result-title"><div><span className="step">03</span><h2>Résultat du traitement</h2></div><span className="success-pill"><CheckCircle2 size={14}/> Terminé</span></div>
        <div className="stats">
          <div className="stat"><span>Contacts analysés</span><strong>{result.total.toLocaleString("fr-FR")}</strong></div>
          <div className="stat"><span>Doublons ignorés</span><strong className="orange">{result.removed.toLocaleString("fr-FR")}</strong></div>
          <div className="stat"><span>Contacts conservés</span><strong className="green">{result.kept.toLocaleString("fr-FR")}</strong></div>
        </div>
        <div className="preview-head"><strong>Aperçu des contacts conservés</strong><span>{result.kept > 8 ? "8 premiers contacts" : `${result.kept} contact(s)`}</span></div>
        <div className="preview-list">
          {preview.length ? preview.map(contact=><div className="preview-row" key={contact.id}><span className="avatar">{contact.name.slice(0,1).toUpperCase()}</span><span className="contact-name">{contact.name}</span><span className="contact-phone">{contact.phones.join(", ") || "Sans numéro"}</span></div>) : <div className="empty">Aucun contact à exporter.</div>}
        </div>
        <div className="result-actions">
          <button className="download-btn" onClick={download} disabled={!result.kept}><Download size={17}/> Télécharger le VCF</button>
          <button className="reset-btn" onClick={()=>{setFiles([]);setResult(null);setError("");}}><RotateCcw size={16}/> Nouveau traitement</button>
        </div>
      </section>}

      <footer><span>VCF Cleaner</span><span><ShieldCheck size={13}/> Tes données restent privées</span><span>Un outil simple, sans compte.</span></footer>
    </main>
  );
}
