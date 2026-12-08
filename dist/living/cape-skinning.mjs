// Split only existing Train influences over a short cloth chain. Armour, body,
// feather and weapon weights remain unchanged; retain the four-influence limit.
export function curveCapeWeights(indices,weights,offset,y,chains){
 const parts=[];let changed=false;
 for(let j=0;j<4;j++){const bone=indices[offset+j],w=weights[offset+j];if(w<=0)continue;const chain=chains[bone];if(!chain||y>=.85){parts.push([bone,w]);continue;}
  const t=Math.max(0,Math.min(1,(y>.57?.85-y:.57-y)/.28)),k=t*t*(3-2*t),a=y>.57?chain[0]:chain[1],b=y>.57?chain[1]:chain[2];
  if(k<1)parts.push([a,w*(1-k)]);if(k>0)parts.push([b,w*k]);changed=true;
 }
 if(!changed||parts.length>4)return false;
 for(let j=0;j<4;j++){indices[offset+j]=parts[j]?.[0]||0;weights[offset+j]=parts[j]?.[1]||0}return true;
}
