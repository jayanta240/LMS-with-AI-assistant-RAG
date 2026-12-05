"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
] as const;

export type LanguageCode = typeof SUPPORTED_LANGUAGES[number]["code"];

const translations: Record<LanguageCode, Record<string, string>> = {
  en: {},
  bn: {
    "Dashboard": "ড্যাশবোর্ড", "Audit Logs": "অডিট লগ", "Companies": "কোম্পানি",
    "Courses": "কোর্স", "Files & Documents": "ফাইল ও নথি", "AI Assistant": "এআই সহায়ক",
    "Settings": "সেটিংস", "Certificate Approvals": "সার্টিফিকেট অনুমোদন",
    "Company Admins": "কোম্পানি অ্যাডমিন", "Employees": "কর্মচারী",
    "Assign Courses": "কোর্স বরাদ্দ", "Departments": "বিভাগ",
    "Department Heads": "বিভাগীয় প্রধান", "Learning & Delivery": "শিক্ষণ ও প্রশিক্ষণ",
    "Assignment Approvals": "অ্যাসাইনমেন্ট অনুমোদন", "Certificate Requests": "সার্টিফিকেট অনুরোধ",
    "Super Admin": "সুপার অ্যাডমিন", "Company Admin": "কোম্পানি অ্যাডমিন",
    "Department Head": "বিভাগীয় প্রধান", "Employee": "কর্মচারী",
    "Learning & Delivery Agent": "শিক্ষণ ও প্রশিক্ষণ এজেন্ট",
    "Notifications": "বিজ্ঞপ্তি", "Mark all read": "সব পড়া হয়েছে চিহ্নিত করুন",
    "Loading notifications...": "বিজ্ঞপ্তি লোড হচ্ছে...", "No notifications": "কোনো বিজ্ঞপ্তি নেই",
    "New system activity will appear here.": "নতুন সিস্টেম কার্যকলাপ এখানে দেখা যাবে।",
    "All caught up": "সব আপডেট দেখা হয়েছে", "Filters": "ফিল্টার",
    "Calendar": "ক্যালেন্ডার", "Account menu": "অ্যাকাউন্ট মেনু",
    "Learner Portal": "শিক্ষার্থী পোর্টাল", "My Courses": "আমার কোর্স",
    "Logout": "লগ আউট", "Open navigation": "নেভিগেশন খুলুন",
    "Close navigation": "নেভিগেশন বন্ধ করুন", "Loading workspace...": "ওয়ার্কস্পেস লোড হচ্ছে...",
  },
  hi: {
    "Dashboard": "डैशबोर्ड", "Audit Logs": "ऑडिट लॉग", "Companies": "कंपनियाँ",
    "Courses": "पाठ्यक्रम", "Files & Documents": "फ़ाइलें और दस्तावेज़", "AI Assistant": "एआई सहायक",
    "Settings": "सेटिंग्स", "Certificate Approvals": "प्रमाणपत्र अनुमोदन",
    "Company Admins": "कंपनी एडमिन", "Employees": "कर्मचारी",
    "Assign Courses": "पाठ्यक्रम आवंटित करें", "Departments": "विभाग",
    "Department Heads": "विभाग प्रमुख", "Learning & Delivery": "शिक्षण और प्रशिक्षण",
    "Assignment Approvals": "असाइनमेंट अनुमोदन", "Certificate Requests": "प्रमाणपत्र अनुरोध",
    "Super Admin": "सुपर एडमिन", "Company Admin": "कंपनी एडमिन",
    "Department Head": "विभाग प्रमुख", "Employee": "कर्मचारी",
    "Learning & Delivery Agent": "लर्निंग और डिलीवरी एजेंट",
    "Notifications": "सूचनाएँ", "Mark all read": "सभी को पढ़ा हुआ चिह्नित करें",
    "Loading notifications...": "सूचनाएँ लोड हो रही हैं...", "No notifications": "कोई सूचना नहीं",
    "New system activity will appear here.": "नई सिस्टम गतिविधि यहाँ दिखाई देगी।",
    "All caught up": "आप अपडेट हैं", "Filters": "फ़िल्टर",
    "Calendar": "कैलेंडर", "Account menu": "खाता मेनू",
    "Learner Portal": "लर्नर पोर्टल", "My Courses": "मेरे पाठ्यक्रम",
    "Logout": "लॉग आउट", "Open navigation": "नेविगेशन खोलें",
    "Close navigation": "नेविगेशन बंद करें", "Loading workspace...": "वर्कस्पेस लोड हो रहा है...",
  },
  mr: {
    "Dashboard": "डॅशबोर्ड", "Audit Logs": "ऑडिट लॉग", "Companies": "कंपन्या",
    "Courses": "अभ्यासक्रम", "Files & Documents": "फाइल्स आणि कागदपत्रे", "AI Assistant": "एआय सहाय्यक",
    "Settings": "सेटिंग्ज", "Certificate Approvals": "प्रमाणपत्र मंजुरी",
    "Company Admins": "कंपनी प्रशासक", "Employees": "कर्मचारी",
    "Assign Courses": "अभ्यासक्रम नियुक्त करा", "Departments": "विभाग",
    "Department Heads": "विभाग प्रमुख", "Learning & Delivery": "शिक्षण आणि प्रशिक्षण",
    "Assignment Approvals": "असाइनमेंट मंजुरी", "Certificate Requests": "प्रमाणपत्र विनंत्या",
    "Super Admin": "सुपर प्रशासक", "Company Admin": "कंपनी प्रशासक",
    "Department Head": "विभाग प्रमुख", "Employee": "कर्मचारी",
    "Learning & Delivery Agent": "शिक्षण आणि प्रशिक्षण एजंट",
    "Notifications": "सूचना", "Mark all read": "सर्व वाचलेले म्हणून चिन्हांकित करा",
    "Loading notifications...": "सूचना लोड होत आहेत...", "No notifications": "सूचना नाहीत",
    "New system activity will appear here.": "नवीन प्रणाली क्रिया येथे दिसतील.",
    "All caught up": "सर्व अद्यतने पाहिली", "Filters": "फिल्टर",
    "Calendar": "दिनदर्शिका", "Account menu": "खाते मेनू",
    "Learner Portal": "विद्यार्थी पोर्टल", "My Courses": "माझे अभ्यासक्रम",
    "Logout": "बाहेर पडा", "Open navigation": "नेव्हिगेशन उघडा",
    "Close navigation": "नेव्हिगेशन बंद करा", "Loading workspace...": "वर्कस्पेस लोड होत आहे...",
  },
  ta: {
    "Dashboard": "டாஷ்போர்டு", "Audit Logs": "தணிக்கை பதிவுகள்", "Companies": "நிறுவனங்கள்",
    "Courses": "பாடநெறிகள்", "Files & Documents": "கோப்புகள் மற்றும் ஆவணங்கள்", "AI Assistant": "AI உதவியாளர்",
    "Settings": "அமைப்புகள்", "Certificate Approvals": "சான்றிதழ் ஒப்புதல்கள்",
    "Company Admins": "நிறுவன நிர்வாகிகள்", "Employees": "பணியாளர்கள்",
    "Assign Courses": "பாடநெறிகளை ஒதுக்கவும்", "Departments": "துறைகள்",
    "Department Heads": "துறைத் தலைவர்கள்", "Learning & Delivery": "கற்றல் மற்றும் பயிற்சி",
    "Assignment Approvals": "ஒதுக்கீட்டு ஒப்புதல்கள்", "Certificate Requests": "சான்றிதழ் கோரிக்கைகள்",
    "Super Admin": "சூப்பர் நிர்வாகி", "Company Admin": "நிறுவன நிர்வாகி",
    "Department Head": "துறைத் தலைவர்", "Employee": "பணியாளர்",
    "Learning & Delivery Agent": "கற்றல் மற்றும் பயிற்சி முகவர்",
    "Notifications": "அறிவிப்புகள்", "Mark all read": "அனைத்தையும் படித்ததாகக் குறிக்கவும்",
    "Loading notifications...": "அறிவிப்புகள் ஏற்றப்படுகின்றன...", "No notifications": "அறிவிப்புகள் இல்லை",
    "New system activity will appear here.": "புதிய செயல்பாடுகள் இங்கே தோன்றும்.",
    "All caught up": "அனைத்தும் புதுப்பிக்கப்பட்டது", "Filters": "வடிகட்டிகள்",
    "Calendar": "நாட்காட்டி", "Account menu": "கணக்கு பட்டியல்",
    "Learner Portal": "கற்றல் தளம்", "My Courses": "எனது பாடநெறிகள்",
    "Logout": "வெளியேறு", "Open navigation": "வழிசெலுத்தலைத் திற",
    "Close navigation": "வழிசெலுத்தலை மூடு", "Loading workspace...": "பணியிடம் ஏற்றப்படுகிறது...",
  },
};

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (text: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const userId = localStorage.getItem("user_id") || "guest";
    const saved = localStorage.getItem(`lms_language_${userId}`) as LanguageCode | null;
    if (saved && SUPPORTED_LANGUAGES.some((item) => item.code === saved)) {
      setLanguageState(saved);
      document.documentElement.lang = saved;
    }

    const token = localStorage.getItem("token");
    if (token) {
      fetch("/api/user-preferences/language", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) return null;
          return response.json();
        })
        .then((data) => {
          if (!active || !data?.language) return;
          const serverLanguage = data.language as LanguageCode;
          if (SUPPORTED_LANGUAGES.some((item) => item.code === serverLanguage)) {
            setLanguageState(serverLanguage);
            localStorage.setItem(`lms_language_${userId}`, serverLanguage);
            document.documentElement.lang = serverLanguage;
          }
        })
        .catch((error) => console.error("Could not load saved language preference:", error))
        .finally(() => { if (active) setReady(true); });
    } else {
      setReady(true);
    }

    return () => { active = false; };
  }, []);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    const userId = localStorage.getItem("user_id") || "guest";
    localStorage.setItem(`lms_language_${userId}`, next);
    document.documentElement.lang = next;

    const token = localStorage.getItem("token");
    if (token) {
      fetch("/api/user-preferences/language", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ language: next }),
      }).then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
      }).catch((error) => console.error("Could not save language preference:", error));
    }
  }, []);

  useEffect(() => {
    if (ready) document.documentElement.lang = language;
  }, [language, ready]);

  const t = useCallback((text: string) => translations[language][text] || text, [language]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
