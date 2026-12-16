/* Spoken fluency is durable; dated test certificates expire for new applications. */
export function hasCurrentLanguage(S,re){
 const certs=S.credentials?.languageCerts||[];
 if(certs.some(c=>re.test(String(c.lang||''))&&c.expiresYear>S.year))return true;
 return (S.education?.languages||[]).some(l=>re.test(String(l))&&(/Fluent|Native/i.test(l)||!certs.some(c=>c.lang===l)));
}

/* Expiry status for one exam id, for the warning on its card. */
export function languageCertStatus(S, examId) {
 const certs=(S.credentials?.languageCerts||[]).filter(c=>c.id===examId);
 if(!certs.length)return null;
 const cert=certs.reduce((a,b)=>(b.expiresYear||0)>(a.expiresYear||0)?b:a);
 const expired=!(cert.expiresYear>S.year);
 const expiringSoon=!expired&&cert.expiresYear<=S.year+1;
 return {cert,expired,expiringSoon,expiresYear:cert.expiresYear,
   warning: expired?`Expired in ${cert.expiresYear}. It no longer counts for study, visa or scholarship applications; sit it again.`
     : expiringSoon?`Expires in ${cert.expiresYear}. Plan a retake before you apply anywhere that needs it.`
     : `Valid until ${cert.expiresYear}.`};
}
