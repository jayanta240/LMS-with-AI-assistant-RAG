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
    "Company Admin Dashboard": "কোম্পানি অ্যাডমিন ড্যাশবোর্ড",
    "Department Head Dashboard": "বিভাগীয় প্রধান ড্যাশবোর্ড",
    "Learning Dashboard": "শিক্ষণ ড্যাশবোর্ড",
    "Super Admin Dashboard": "সুপার অ্যাডমিন ড্যাশবোর্ড",
    "Choose display language": "প্রদর্শনের ভাষা নির্বাচন করুন",
    "This changes the language preference for your account": "এটি আপনার অ্যাকাউন্টের ভাষার পছন্দ পরিবর্তন করবে",
    "CPUTEK LMS · Overview": "CPUTEK LMS · সারসংক্ষেপ",
    "Monitor platform activity, companies, and learning performance across your organization.": "আপনার প্রতিষ্ঠানের প্ল্যাটফর্ম কার্যকলাপ, কোম্পানি এবং শেখার অগ্রগতি পর্যবেক্ষণ করুন।",
    "Track your company’s learning activity, courses, and team progress.": "আপনার কোম্পানির শেখার কার্যকলাপ, কোর্স এবং দলের অগ্রগতি পর্যবেক্ষণ করুন।",
    "Review your department’s learning activity and course progress.": "আপনার বিভাগের শেখার কার্যকলাপ এবং কোর্সের অগ্রগতি পর্যালোচনা করুন।",
    "Pick up where you left off and keep your learning progress moving.": "যেখান থেকে শেষ করেছিলেন সেখান থেকে শেখা চালিয়ে যান।",
    "Live platform metrics": "প্ল্যাটফর্মের লাইভ পরিসংখ্যান",
    "Total Companies": "মোট কোম্পানি",
    "Users": "ব্যবহারকারী",
    "Registered companies": "নিবন্ধিত কোম্পানি",
    "Current users": "বর্তমান ব্যবহারকারী",
    "Total Users": "মোট ব্যবহারকারী",
    "Current platform users": "প্ল্যাটফর্মের বর্তমান ব্যবহারকারী",
    "Active Users": "সক্রিয় ব্যবহারকারী",
    "Active in the last 30 days": "গত ৩০ দিনে সক্রিয়",
    "Total Courses": "মোট কোর্স",
    "Available courses": "উপলব্ধ কোর্স",
    "Knowledge Files": "জ্ঞানভিত্তিক ফাইল",
    "Uploaded files": "আপলোড করা ফাইল",
    "Total Learning Hours": "মোট শেখার সময়",
    "Tracked active learning time": "নথিভুক্ত সক্রিয় শেখার সময়",
    "Course Completion Rate": "কোর্স সম্পূর্ণ করার হার",
    "Fully completed enrollments": "সম্পূর্ণ করা এনরোলমেন্ট",
    "Certificates Issued": "প্রদত্ত সার্টিফিকেট",
    "Issued certificates": "প্রদত্ত সার্টিফিকেট",
    "AI Conversations": "এআই কথোপকথন",
    "Recorded AI chat sessions": "রেকর্ড করা এআই চ্যাট সেশন",
    "Learning & Delivery Workspace": "লার্নিং ও ডেলিভারি ওয়ার্কস্পেস",
    "Opening your company’s Learning & Delivery approvals.": "আপনার কোম্পানির লার্নিং ও ডেলিভারি অনুমোদন খোলা হচ্ছে।",
    "Loading dashboard metrics": "ড্যাশবোর্ডের পরিসংখ্যান লোড হচ্ছে...",
    "Fetching the latest information…": "সর্বশেষ তথ্য আনা হচ্ছে…",
    "Search...": "খুঁজুন...",
    "Delete this course?": "এই কোর্সটি মুছে ফেলবেন?",
    "Manage Lessons": "পাঠ পরিচালনা করুন",
    "My Lesson Notes": "আমার পাঠের নোট",
    "Private notes saved for this lesson": "এই পাঠের জন্য সংরক্ষিত ব্যক্তিগত নোট",
    "Loading your note...": "আপনার নোট লোড হচ্ছে...",
    "Write your key points, questions, or revision notes...": "আপনার মূল বিষয়, প্রশ্ন বা পুনরাবৃত্তির নোট লিখুন...",
    "Delete": "মুছুন",
    "Saving...": "সংরক্ষণ হচ্ছে...",
    "Update Note": "নোট আপডেট করুন",
    "Save Note": "নোট সংরক্ষণ করুন",
    "Note saved.": "নোট সংরক্ষিত হয়েছে।",
    "Note deleted.": "নোট মুছে ফেলা হয়েছে।",
    "Write something before saving.": "সংরক্ষণের আগে কিছু লিখুন।",
    "Unable to load your note.": "আপনার নোট লোড করা যায়নি।",
    "Unable to save your note.": "আপনার নোট সংরক্ষণ করা যায়নি।",
    "Unable to delete your note.": "আপনার নোট মুছে ফেলা যায়নি।",
    "Notifications": "বিজ্ঞপ্তি",
    "Filters": "ফিল্টার",
    "Back to sign in": "সাইন ইন-এ ফিরে যান",
    "Forgot password?": "পাসওয়ার্ড ভুলে গেছেন?",
    "Enter the 6-digit code sent to your email and choose a new password.": "আপনার ইমেলে পাঠানো ৬ সংখ্যার কোড লিখুন এবং নতুন পাসওয়ার্ড বেছে নিন।",
    "Enter the email address associated with your LMS account. We will send you a one-time code.": "আপনার LMS অ্যাকাউন্টের ইমেল ঠিকানা লিখুন। আমরা একটি এককালীন কোড পাঠাব।",
    "Email address": "ইমেল ঠিকানা",
    "Sending OTP...": "OTP পাঠানো হচ্ছে...",
    "Send OTP": "OTP পাঠান",
    "6-digit OTP": "৬ সংখ্যার OTP",
    "Enter OTP": "OTP লিখুন",
    "New password": "নতুন পাসওয়ার্ড",
    "At least 8 characters": "কমপক্ষে ৮টি অক্ষর",
    "Confirm new password": "নতুন পাসওয়ার্ড নিশ্চিত করুন",
    "Re-enter new password": "নতুন পাসওয়ার্ড আবার লিখুন",
    "Resetting password...": "পাসওয়ার্ড রিসেট হচ্ছে...",
    "Reset password": "পাসওয়ার্ড রিসেট করুন",
    "Resend OTP": "OTP আবার পাঠান",
    "The OTP expires after 10 minutes and is limited to 5 verification attempts.": "OTP ১০ মিনিট পর মেয়াদোত্তীর্ণ হবে এবং সর্বোচ্চ ৫ বার যাচাই করা যাবে।",
    "Enter a valid email address.": "একটি সঠিক ইমেল ঠিকানা লিখুন।",
    "Enter the 6-digit OTP from your email.": "আপনার ইমেল থেকে ৬ সংখ্যার OTP লিখুন।",
    "Your new password must contain at least 8 characters.": "নতুন পাসওয়ার্ডে কমপক্ষে ৮টি অক্ষর থাকতে হবে।",
    "The passwords do not match.": "পাসওয়ার্ড দুটি মেলেনি।",
    "Could not request an OTP. Please try again.": "OTP চাওয়া যায়নি। আবার চেষ্টা করুন।",
    "If an account exists for that email, an OTP has been sent.": "এই ইমেলের জন্য অ্যাকাউন্ট থাকলে একটি OTP পাঠানো হয়েছে।",
    "Could not reset the password.": "পাসওয়ার্ড রিসেট করা যায়নি।",
    "Password reset successfully.": "পাসওয়ার্ড সফলভাবে রিসেট হয়েছে。",
  },
  hi: {
    "Company Admin Dashboard": "कंपनी एडमिन डैशबोर्ड",
    "Department Head Dashboard": "विभाग प्रमुख डैशबोर्ड",
    "Learning Dashboard": "लर्निंग डैशबोर्ड",
    "Super Admin Dashboard": "सुपर एडमिन डैशबोर्ड",
    "Choose display language": "प्रदर्शन भाषा चुनें",
    "This changes the language preference for your account": "इससे आपके खाते की भाषा प्राथमिकता बदलेगी",
    "CPUTEK LMS · Overview": "CPUTEK LMS · अवलोकन",
    "Monitor platform activity, companies, and learning performance across your organization.": "अपने संगठन में प्लेटफ़ॉर्म गतिविधि, कंपनियों और सीखने की प्रगति पर नज़र रखें।",
    "Track your company’s learning activity, courses, and team progress.": "अपनी कंपनी की सीखने की गतिविधियों, पाठ्यक्रमों और टीम की प्रगति को ट्रैक करें।",
    "Review your department’s learning activity and course progress.": "अपने विभाग की सीखने की गतिविधियों और पाठ्यक्रम की प्रगति की समीक्षा करें।",
    "Pick up where you left off and keep your learning progress moving.": "जहाँ छोड़ा था वहीं से सीखना जारी रखें।",
    "Live platform metrics": "लाइव प्लेटफ़ॉर्म आँकड़े",
    "Total Companies": "कुल कंपनियाँ",
    "Users": "उपयोगकर्ता",
    "Registered companies": "पंजीकृत कंपनियाँ",
    "Current users": "वर्तमान उपयोगकर्ता",
    "Total Users": "कुल उपयोगकर्ता",
    "Current platform users": "प्लेटफ़ॉर्म के वर्तमान उपयोगकर्ता",
    "Active Users": "सक्रिय उपयोगकर्ता",
    "Active in the last 30 days": "पिछले 30 दिनों में सक्रिय",
    "Total Courses": "कुल पाठ्यक्रम",
    "Available courses": "उपलब्ध पाठ्यक्रम",
    "Knowledge Files": "ज्ञान फ़ाइलें",
    "Uploaded files": "अपलोड की गई फ़ाइलें",
    "Total Learning Hours": "कुल सीखने के घंटे",
    "Tracked active learning time": "दर्ज सक्रिय सीखने का समय",
    "Course Completion Rate": "पाठ्यक्रम पूर्णता दर",
    "Fully completed enrollments": "पूरी तरह पूर्ण नामांकन",
    "Certificates Issued": "जारी प्रमाणपत्र",
    "Issued certificates": "जारी किए गए प्रमाणपत्र",
    "AI Conversations": "AI बातचीत",
    "Recorded AI chat sessions": "रिकॉर्ड की गई AI चैट",
    "Learning & Delivery Workspace": "लर्निंग और डिलीवरी कार्यक्षेत्र",
    "Opening your company’s Learning & Delivery approvals.": "आपकी कंपनी के लर्निंग और डिलीवरी अनुमोदन खोले जा रहे हैं।",
    "Loading dashboard metrics": "डैशबोर्ड आँकड़े लोड हो रहे हैं...",
    "Fetching the latest information…": "नवीनतम जानकारी प्राप्त की जा रही है…",
    "Search...": "खोजें...",
    "Delete this course?": "क्या आप इस पाठ्यक्रम को हटाना चाहते हैं?",
    "Manage Lessons": "पाठ प्रबंधित करें",
    "My Lesson Notes": "मेरे पाठ के नोट्स",
    "Private notes saved for this lesson": "इस पाठ के लिए सहेजे गए निजी नोट्स",
    "Loading your note...": "आपका नोट लोड हो रहा है...",
    "Write your key points, questions, or revision notes...": "अपने मुख्य बिंदु, प्रश्न या पुनरावृत्ति नोट्स लिखें...",
    "Delete": "हटाएँ",
    "Saving...": "सहेजा जा रहा है...",
    "Update Note": "नोट अपडेट करें",
    "Save Note": "नोट सहेजें",
    "Note saved.": "नोट सहेजा गया।",
    "Note deleted.": "नोट हटा दिया गया।",
    "Write something before saving.": "सहेजने से पहले कुछ लिखें।",
    "Unable to load your note.": "आपका नोट लोड नहीं हो सका।",
    "Unable to save your note.": "आपका नोट सहेजा नहीं जा सका।",
    "Unable to delete your note.": "आपका नोट हटाया नहीं जा सका।",
    "Notifications": "सूचनाएँ",
    "Filters": "फ़िल्टर",
    "Back to sign in": "साइन इन पर वापस जाएँ",
    "Forgot password?": "पासवर्ड भूल गए?",
    "Enter the 6-digit code sent to your email and choose a new password.": "आपके ईमेल पर भेजा गया 6 अंकों का कोड दर्ज करें और नया पासवर्ड चुनें।",
    "Enter the email address associated with your LMS account. We will send you a one-time code.": "अपने LMS खाते से जुड़ा ईमेल पता दर्ज करें। हम आपको एक बार उपयोग होने वाला कोड भेजेंगे।",
    "Email address": "ईमेल पता",
    "Sending OTP...": "OTP भेजा जा रहा है...",
    "Send OTP": "OTP भेजें",
    "6-digit OTP": "6 अंकों का OTP",
    "Enter OTP": "OTP दर्ज करें",
    "New password": "नया पासवर्ड",
    "At least 8 characters": "कम से कम 8 अक्षर",
    "Confirm new password": "नए पासवर्ड की पुष्टि करें",
    "Re-enter new password": "नया पासवर्ड फिर से दर्ज करें",
    "Resetting password...": "पासवर्ड रीसेट हो रहा है...",
    "Reset password": "पासवर्ड रीसेट करें",
    "Resend OTP": "OTP दोबारा भेजें",
    "The OTP expires after 10 minutes and is limited to 5 verification attempts.": "OTP 10 मिनट बाद समाप्त हो जाएगा और अधिकतम 5 बार सत्यापन किया जा सकता है।",
    "Enter a valid email address.": "मान्य ईमेल पता दर्ज करें।",
    "Enter the 6-digit OTP from your email.": "अपने ईमेल से 6 अंकों का OTP दर्ज करें।",
    "Your new password must contain at least 8 characters.": "आपके नए पासवर्ड में कम से कम 8 अक्षर होने चाहिए।",
    "The passwords do not match.": "दोनों पासवर्ड मेल नहीं खाते।",
    "Could not request an OTP. Please try again.": "OTP का अनुरोध नहीं किया जा सका। फिर से प्रयास करें।",
    "If an account exists for that email, an OTP has been sent.": "यदि इस ईमेल का खाता मौजूद है, तो OTP भेज दिया गया है।",
    "Could not reset the password.": "पासवर्ड रीसेट नहीं किया जा सका।",
    "Password reset successfully.": "पासवर्ड सफलतापूर्वक रीसेट हुआ।",
  },
  mr: {
    "Company Admin Dashboard": "कंपनी प्रशासक डॅशबोर्ड",
    "Department Head Dashboard": "विभाग प्रमुख डॅशबोर्ड",
    "Learning Dashboard": "शिक्षण डॅशबोर्ड",
    "Super Admin Dashboard": "सुपर प्रशासक डॅशबोर्ड",
    "Choose display language": "प्रदर्शन भाषा निवडा",
    "This changes the language preference for your account": "यामुळे तुमच्या खात्याची भाषा पसंती बदलेल",
    "CPUTEK LMS · Overview": "CPUTEK LMS · आढावा",
    "Monitor platform activity, companies, and learning performance across your organization.": "तुमच्या संस्थेतील प्लॅटफॉर्म क्रियाकलाप, कंपन्या आणि शिक्षण प्रगतीवर लक्ष ठेवा.",
    "Track your company’s learning activity, courses, and team progress.": "तुमच्या कंपनीच्या शिक्षण क्रियाकलाप, अभ्यासक्रम आणि टीमची प्रगती पाहा.",
    "Review your department’s learning activity and course progress.": "तुमच्या विभागाच्या शिक्षण क्रियाकलाप आणि अभ्यासक्रमाच्या प्रगतीचा आढावा घ्या.",
    "Pick up where you left off and keep your learning progress moving.": "जिथे थांबला होता तिथून शिक्षण सुरू ठेवा.",
    "Live platform metrics": "थेट प्लॅटफॉर्म आकडेवारी",
    "Total Companies": "एकूण कंपन्या",
    "Users": "वापरकर्ते",
    "Registered companies": "नोंदणीकृत कंपन्या",
    "Current users": "सध्याचे वापरकर्ते",
    "Total Users": "एकूण वापरकर्ते",
    "Current platform users": "प्लॅटफॉर्मवरील सध्याचे वापरकर्ते",
    "Active Users": "सक्रिय वापरकर्ते",
    "Active in the last 30 days": "गेल्या ३० दिवसांत सक्रिय",
    "Total Courses": "एकूण अभ्यासक्रम",
    "Available courses": "उपलब्ध अभ्यासक्रम",
    "Knowledge Files": "ज्ञान फाइल्स",
    "Uploaded files": "अपलोड केलेल्या फाइल्स",
    "Total Learning Hours": "एकूण शिक्षण तास",
    "Tracked active learning time": "नोंदवलेला सक्रिय शिक्षण वेळ",
    "Course Completion Rate": "अभ्यासक्रम पूर्णता दर",
    "Fully completed enrollments": "पूर्ण झालेले प्रवेश",
    "Certificates Issued": "जारी प्रमाणपत्रे",
    "Issued certificates": "जारी केलेली प्रमाणपत्रे",
    "AI Conversations": "AI संभाषणे",
    "Recorded AI chat sessions": "नोंदवलेली AI चॅट सत्रे",
    "Learning & Delivery Workspace": "लर्निंग आणि डिलिव्हरी कार्यक्षेत्र",
    "Opening your company’s Learning & Delivery approvals.": "तुमच्या कंपनीची लर्निंग आणि डिलिव्हरी मंजुरी उघडत आहे.",
    "Loading dashboard metrics": "डॅशबोर्ड आकडेवारी लोड होत आहे...",
    "Fetching the latest information…": "नवीनतम माहिती आणली जात आहे…",
    "Search...": "शोधा...",
    "Delete this course?": "हा अभ्यासक्रम हटवायचा आहे का?",
    "Manage Lessons": "धडे व्यवस्थापित करा",
    "My Lesson Notes": "माझ्या धड्याच्या नोंदी",
    "Private notes saved for this lesson": "या धड्यासाठी जतन केलेल्या खाजगी नोंदी",
    "Loading your note...": "तुमची नोंद लोड होत आहे...",
    "Write your key points, questions, or revision notes...": "तुमचे मुख्य मुद्दे, प्रश्न किंवा उजळणीच्या नोंदी लिहा...",
    "Delete": "हटवा",
    "Saving...": "जतन करत आहे...",
    "Update Note": "नोंद अद्ययावत करा",
    "Save Note": "नोंद जतन करा",
    "Note saved.": "नोंद जतन झाली.",
    "Note deleted.": "नोंद हटवली.",
    "Write something before saving.": "जतन करण्यापूर्वी काहीतरी लिहा.",
    "Unable to load your note.": "तुमची नोंद लोड करता आली नाही.",
    "Unable to save your note.": "तुमची नोंद जतन करता आली नाही.",
    "Unable to delete your note.": "तुमची नोंद हटवता आली नाही.",
    "Notifications": "सूचना",
    "Filters": "फिल्टर",
    "Back to sign in": "साइन इनवर परत जा",
    "Forgot password?": "पासवर्ड विसरलात?",
    "Enter the 6-digit code sent to your email and choose a new password.": "तुमच्या ईमेलवर पाठवलेला ६ अंकी कोड टाका आणि नवीन पासवर्ड निवडा.",
    "Enter the email address associated with your LMS account. We will send you a one-time code.": "तुमच्या LMS खात्याशी संबंधित ईमेल पत्ता टाका. आम्ही एकदाच वापरता येणारा कोड पाठवू.",
    "Email address": "ईमेल पत्ता",
    "Sending OTP...": "OTP पाठवत आहे...",
    "Send OTP": "OTP पाठवा",
    "6-digit OTP": "६ अंकी OTP",
    "Enter OTP": "OTP टाका",
    "New password": "नवीन पासवर्ड",
    "At least 8 characters": "किमान ८ अक्षरे",
    "Confirm new password": "नवीन पासवर्डची पुष्टी करा",
    "Re-enter new password": "नवीन पासवर्ड पुन्हा टाका",
    "Resetting password...": "पासवर्ड रीसेट होत आहे...",
    "Reset password": "पासवर्ड रीसेट करा",
    "Resend OTP": "OTP पुन्हा पाठवा",
    "The OTP expires after 10 minutes and is limited to 5 verification attempts.": "OTP १० मिनिटांनी कालबाह्य होईल आणि जास्तीत जास्त ५ वेळा पडताळणी करता येईल.",
    "Enter a valid email address.": "वैध ईमेल पत्ता टाका.",
    "Enter the 6-digit OTP from your email.": "तुमच्या ईमेलमधील ६ अंकी OTP टाका.",
    "Your new password must contain at least 8 characters.": "नवीन पासवर्डमध्ये किमान ८ अक्षरे असावीत.",
    "The passwords do not match.": "दोन्ही पासवर्ड जुळत नाहीत.",
    "Could not request an OTP. Please try again.": "OTP मागवता आला नाही. पुन्हा प्रयत्न करा.",
    "If an account exists for that email, an OTP has been sent.": "या ईमेलसाठी खाते असल्यास OTP पाठवला आहे.",
    "Could not reset the password.": "पासवर्ड रीसेट करता आला नाही.",
    "Password reset successfully.": "पासवर्ड यशस्वीरीत्या रीसेट झाला.",
  },
  ta: {
    "Company Admin Dashboard": "நிறுவன நிர்வாகி டாஷ்போர்டு",
    "Department Head Dashboard": "துறைத் தலைவர் டாஷ்போர்டு",
    "Learning Dashboard": "கற்றல் டாஷ்போர்டு",
    "Super Admin Dashboard": "சூப்பர் நிர்வாகி டாஷ்போர்டு",
    "Choose display language": "காட்சி மொழியைத் தேர்ந்தெடுக்கவும்",
    "This changes the language preference for your account": "இது உங்கள் கணக்கின் மொழி விருப்பத்தை மாற்றும்",
    "CPUTEK LMS · Overview": "CPUTEK LMS · கண்ணோட்டம்",
    "Monitor platform activity, companies, and learning performance across your organization.": "உங்கள் நிறுவனத்தின் தளச் செயல்பாடுகள், நிறுவனங்கள் மற்றும் கற்றல் முன்னேற்றத்தைக் கண்காணிக்கவும்.",
    "Track your company’s learning activity, courses, and team progress.": "உங்கள் நிறுவனத்தின் கற்றல் செயல்பாடுகள், பாடநெறிகள் மற்றும் குழு முன்னேற்றத்தைக் கண்காணிக்கவும்.",
    "Review your department’s learning activity and course progress.": "உங்கள் துறையின் கற்றல் செயல்பாடுகள் மற்றும் பாடநெறி முன்னேற்றத்தை மதிப்பாய்வு செய்யவும்.",
    "Pick up where you left off and keep your learning progress moving.": "நீங்கள் விட்ட இடத்திலிருந்து கற்றலைத் தொடரவும்.",
    "Live platform metrics": "நேரடி தள அளவீடுகள்",
    "Total Companies": "மொத்த நிறுவனங்கள்",
    "Users": "பயனர்கள்",
    "Registered companies": "பதிவுசெய்யப்பட்ட நிறுவனங்கள்",
    "Current users": "தற்போதைய பயனர்கள்",
    "Total Users": "மொத்த பயனர்கள்",
    "Current platform users": "தளத்தின் தற்போதைய பயனர்கள்",
    "Active Users": "செயலில் உள்ள பயனர்கள்",
    "Active in the last 30 days": "கடந்த 30 நாட்களில் செயலில்",
    "Total Courses": "மொத்த பாடநெறிகள்",
    "Available courses": "கிடைக்கும் பாடநெறிகள்",
    "Knowledge Files": "அறிவு கோப்புகள்",
    "Uploaded files": "பதிவேற்றிய கோப்புகள்",
    "Total Learning Hours": "மொத்த கற்றல் நேரம்",
    "Tracked active learning time": "பதிவுசெய்யப்பட்ட செயலில் கற்றல் நேரம்",
    "Course Completion Rate": "பாடநெறி நிறைவு விகிதம்",
    "Fully completed enrollments": "முழுமையாக முடிக்கப்பட்ட பதிவுகள்",
    "Certificates Issued": "வழங்கப்பட்ட சான்றிதழ்கள்",
    "Issued certificates": "வழங்கப்பட்ட சான்றிதழ்கள்",
    "AI Conversations": "AI உரையாடல்கள்",
    "Recorded AI chat sessions": "பதிவுசெய்யப்பட்ட AI அரட்டை அமர்வுகள்",
    "Learning & Delivery Workspace": "கற்றல் மற்றும் வழங்கல் பணியிடம்",
    "Opening your company’s Learning & Delivery approvals.": "உங்கள் நிறுவனத்தின் கற்றல் மற்றும் வழங்கல் ஒப்புதல்கள் திறக்கப்படுகின்றன.",
    "Loading dashboard metrics": "டாஷ்போர்டு அளவீடுகள் ஏற்றப்படுகின்றன...",
    "Fetching the latest information…": "சமீபத்திய தகவல் பெறப்படுகிறது…",
    "Search...": "தேடுக...",
    "Delete this course?": "இந்தப் பாடநெறியை நீக்க விரும்புகிறீர்களா?",
    "Manage Lessons": "பாடங்களை நிர்வகிக்கவும்",
    "My Lesson Notes": "எனது பாடக் குறிப்புகள்",
    "Private notes saved for this lesson": "இந்தப் பாடத்திற்காகச் சேமிக்கப்பட்ட தனிப்பட்ட குறிப்புகள்",
    "Loading your note...": "உங்கள் குறிப்பு ஏற்றப்படுகிறது...",
    "Write your key points, questions, or revision notes...": "முக்கிய குறிப்புகள், கேள்விகள் அல்லது மறுபயிற்சி குறிப்புகளை எழுதுங்கள்...",
    "Delete": "நீக்கு",
    "Saving...": "சேமிக்கப்படுகிறது...",
    "Update Note": "குறிப்பைப் புதுப்பிக்கவும்",
    "Save Note": "குறிப்பைச் சேமிக்கவும்",
    "Note saved.": "குறிப்பு சேமிக்கப்பட்டது.",
    "Note deleted.": "குறிப்பு நீக்கப்பட்டது.",
    "Write something before saving.": "சேமிப்பதற்கு முன் ஏதாவது எழுதவும்.",
    "Unable to load your note.": "உங்கள் குறிப்பை ஏற்ற முடியவில்லை.",
    "Unable to save your note.": "உங்கள் குறிப்பைச் சேமிக்க முடியவில்லை.",
    "Unable to delete your note.": "உங்கள் குறிப்பை நீக்க முடியவில்லை.",
    "Notifications": "அறிவிப்புகள்",
    "Filters": "வடிகட்டிகள்",
    "Back to sign in": "உள்நுழைவுக்குத் திரும்பு",
    "Forgot password?": "கடவுச்சொல் மறந்துவிட்டதா?",
    "Enter the 6-digit code sent to your email and choose a new password.": "உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்ட 6 இலக்கக் குறியீட்டை உள்ளிட்டு புதிய கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.",
    "Enter the email address associated with your LMS account. We will send you a one-time code.": "உங்கள் LMS கணக்குடன் இணைக்கப்பட்ட மின்னஞ்சல் முகவரியை உள்ளிடவும். ஒருமுறை பயன்படுத்தும் குறியீட்டை அனுப்புவோம்.",
    "Email address": "மின்னஞ்சல் முகவரி",
    "Sending OTP...": "OTP அனுப்பப்படுகிறது...",
    "Send OTP": "OTP அனுப்பு",
    "6-digit OTP": "6 இலக்க OTP",
    "Enter OTP": "OTP உள்ளிடவும்",
    "New password": "புதிய கடவுச்சொல்",
    "At least 8 characters": "குறைந்தது 8 எழுத்துகள்",
    "Confirm new password": "புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்",
    "Re-enter new password": "புதிய கடவுச்சொல்லை மீண்டும் உள்ளிடவும்",
    "Resetting password...": "கடவுச்சொல் மீட்டமைக்கப்படுகிறது...",
    "Reset password": "கடவுச்சொல்லை மீட்டமை",
    "Resend OTP": "OTP மீண்டும் அனுப்பு",
    "The OTP expires after 10 minutes and is limited to 5 verification attempts.": "OTP 10 நிமிடங்களில் காலாவதியாகும்; அதிகபட்சம் 5 முறை சரிபார்க்கலாம்.",
    "Enter a valid email address.": "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
    "Enter the 6-digit OTP from your email.": "உங்கள் மின்னஞ்சலில் உள்ள 6 இலக்க OTP-ஐ உள்ளிடவும்.",
    "Your new password must contain at least 8 characters.": "புதிய கடவுச்சொல்லில் குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.",
    "The passwords do not match.": "கடவுச்சொற்கள் பொருந்தவில்லை.",
    "Could not request an OTP. Please try again.": "OTP கோர முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
    "If an account exists for that email, an OTP has been sent.": "அந்த மின்னஞ்சலுக்கு கணக்கு இருந்தால் OTP அனுப்பப்பட்டுள்ளது.",
    "Could not reset the password.": "கடவுச்சொல்லை மீட்டமைக்க முடியவில்லை.",
    "Password reset successfully.": "கடவுச்சொல் வெற்றிகரமாக மீட்டமைக்கப்பட்டது.",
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
