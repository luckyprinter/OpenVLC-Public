export function findMatches(rows, query, scope='all', status='all') {
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return rows.filter(row=>(scope==='all'||row.scope===scope)&&(status==='all'||row.status===status))
  .map(row=>{
   const title=row.title.toLowerCase();
   const text=[title,row.description,row.keywords].join(' ').toLowerCase();
   if(!terms.every(term=>text.includes(term))) return null;
   const score=terms.reduce((sum,term)=>sum+(title.includes(term)?3:1),0);
   return {row,score};
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(result=>result.row);
}
