"use client"; 
 import { useEffect, useState } from "react"; 
 
 export default function BrandName() { 
   // خلي النص الافتراضي نفسه اللي يطلع من السيرفر 
   const [label, setLabel] = useState("WNX Platform"); 
 
   useEffect(() => { 
     // بعد ما يركب الكود بالمتصفح غيّر حسب لغة المستخدم 
     if (navigator.language.startsWith("ar")) { 
       setLabel("منصة WNX"); 
     } 
   }, []); 
 
   return ( 
     <span className="text-xl font-bold bg-gradient-to-r from-primary via-blue-600 to-purple-600 bg-clip-text text-transparent"> 
       {label} 
     </span> 
   ); 
 }