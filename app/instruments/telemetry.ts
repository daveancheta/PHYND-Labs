import { wave } from "../aerodynamics/settings";
import { motion, samples } from "../structural/settings";
import { fps, type Frame } from "./frames";

export function channels(frame:Frame){
  const s=frame.settings;
  if("test" in s){
    const {bend,compression}=motion(s,frame.phase);
    const deflection=s.test==="Landing gear"?compression/.31:bend/1.55;
    return {
      test:s.test==="Materials"?samples[s.sample][0]:s.test,
      names:["Input %","Motion %"],
      values:[s.test==="Materials"?0:s.amplitude,deflection*100],
    };
  }
  // A virtual probe samples the centre streamline at x=9 in the animated wake.
  const wake=s.speed?s.turbulence*wave(9*1.9-frame.phase*.21*3.8)/1.29:0;
  return {test:"Wind tunnel",names:["Wind m/s","Wake %"],values:[s.speed,wake]};
}

export function traces(frames:Frame[],start:number,span:number){
  const paths=["",""];
  for(const frame of frames){
    const x=(frame.t-start)/span*500;
    if(x<0||x>500.01)continue;
    const {values}=channels(frame);
    values.forEach((value,i)=>{
      const y=i===0?48-value*.42:("test" in frame.settings?97-value*.39:76-value*.21);
      paths[i]+=(paths[i]?" L":"M")+x.toFixed(2)+" "+y.toFixed(2);
    });
  }
  return paths;
}

function download(content:string,type:string,name:string){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export function report(frames:Frame[],started:string,format:"html"|"csv"){
  const first=frames[0],end=frames[frames.length-1].t;
  const name=("test" in first.settings?"structural":"aerodynamics")+"-"+started.replace(/[:.]/g,"-");
  const data=frames.map(channels);
  const names=data[0].names;
  const fields=Object.keys(first.settings);
  if(format==="csv"){
    const rows=[["Seconds","Test",...names,"Thermal","Animation position",...fields]];
    frames.forEach((f,i)=>rows.push([f.t.toFixed(5),data[i].test,...data[i].values.map(n=>n.toFixed(3)),
      String(f.thermal),String(f.phase),...Object.values(f.settings).map(String)]));
    download(rows.map(row=>row.join(",")).join("\r\n"),"text/csv;charset=utf-8",name+".csv");
    return;
  }
  const paths=traces(frames,0,Math.max(end,.001));
  const tests=[...new Set(data.map(row=>row.test))];
  const summary=tests.map(test=>{
    const rows=data.filter(row=>row.test===test);
    const ranges=names.map((_,i)=>{
      const values=rows.map(row=>row.values[i]);
      return "<td>"+Math.min(...values).toFixed(1)+" to "+Math.max(...values).toFixed(1)+"</td>";
    });
    return "<tr><td>"+test+"</td>"+ranges.join("")+"</tr>";
  }).join("");
  const settings=fields.map((key,i)=>{
    const values=[...new Set(frames.map(f=>Object.values(f.settings)[i]))];
    const range=values.length>6?Math.min(...values.map(Number))+" to "+Math.max(...values.map(Number)):values.join(", ");
    return "<tr><td>"+key+"</td><td>"+range+"</td></tr>";
  }).join("");
  const description="test" in first.settings?
    "Input is the selected animation amplitude. Motion shows wing deflection or gear compression relative to the display range. Material samples have no mechanical trace.":
    "Wind is the selected virtual speed. Wake represents the signed displacement of a simulated downstream airflow probe on a relative scale.";
  const html=`<!DOCTYPE html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>PHYND Labs experiment report</title>
  <style>body{margin:5% auto;padding:0 5%;max-width:760px;color:#102235;font:15px/1.5 system-ui}h1{letter-spacing:-.04em}
  table{width:100%;border-collapse:collapse}td,th{padding:6px 10px;border-bottom:1px solid #cad7dd;text-align:left}
  svg{width:100%;border:1px solid #ddd}small{color:#415971}section{break-inside:avoid}</style>
  <strong>PHYND Labs / Virtual testing</strong><h1>Experiment report</h1>
  <p>${new Date(started).toUTCString()} · ${end.toFixed(2)} s · ${frames.length} recorded states</p>
  <p>Illustrative simulation. The traces describe animation settings and motion. They do not measure physical forces, temperatures or aircraft limits.</p>
  <section><h2>Channel ranges</h2><p>${description}</p><table><tr><th>Test</th><th>${names[0]}</th><th>${names[1]}</th></tr>${summary}</table>
  <p><b style="color:#007c79">${names[0]}</b> above · <b style="color:#ba460b">${names[1]}</b> below</p>
  <svg viewBox="0 0 500 100"><path d="M0 50H500 M125 0V100 M250 0V100 M375 0V100" stroke="#ddd"/>
  <path d="${paths[0]}" fill="none" stroke="#007c79"/><path d="${paths[1]}" fill="none" stroke="#ba460b"/></svg>
  <small>0 to ${end.toFixed(2)} s · Replay interpolates at ${fps} virtual frames/s</small></section>
  <section><h2>Recorded settings</h2><table>${settings}<tr><td>Thermal palette</td><td>${frames.some(f=>f.thermal)?"Used":"Off"}</td></tr></table></section></html>`;
  download(html,"text/html;charset=utf-8",name+".html");
}
