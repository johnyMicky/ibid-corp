# IBID-CORP-ის დაყენება

## 1. Firebase

1. Firebase Console-ში შექმენით ცალკე პროექტი და დაამატეთ Web app. შეინახეთ Project ID, Web API key, Auth domain, Storage bucket და App ID.
2. Authentication → Sign-in method-ში ჩართეთ **Email/Password**. Google-ით შესვლისთვის ჩართეთ **Google** და მიუთითეთ პროექტის საკონტაქტო მისამართი. Authentication → Settings → Authorized domains-ში დაამატეთ საიტის და საცდელი გარემოს დომენები. ლოკალური ტესტისთვის საჭიროების შემთხვევაში დაამატეთ `localhost`.
3. შექმენით Firestore-ის ნაგულისხმევი ბაზა Native რეჟიმში. შექმენით Firebase Storage-ის bucket და ჩაინიშნეთ მისი ზუსტი სახელი. შესაძლებელია საჭირო გახდეს Blaze გეგმაზე გადასვლა.
4. შექმენით ამ აპის სერვერული service account. წვდომა მიეცით მხოლოდ სამიზნე Firebase პროექტის Authentication-სა და Firestore-ზე, ასევე ფაილებისთვის განკუთვნილ bucket-ზე. ამ ანგარიშს სჭირდება მომხმარებლების შექმნა და მართვა, Firestore-ის დოკუმენტების წაკითხვა და ჩაწერა და Storage-ის ობიექტებზე წვდომა. კერძო გასაღები შეინახეთ Vercel-ის server-only ცვლადებში ან ადგილობრივი სკრიპტისთვის გამოიყენეთ `GOOGLE_APPLICATION_CREDENTIALS`.
5. დააყენეთ Node.js 24 და გაუშვით:

   ```sh
   npm ci
   npx firebase login
   npx firebase deploy --project YOUR_PROJECT_ID --only firestore:rules,firestore:indexes,storage
   ```

6. Firebase Console-ში `requestLimits` კოლექციისთვის ჩართეთ TTL ველზე `expiresAt`, რათა ვადაგასული მოთხოვნის მრიცხველები ავტომატურად წაიშალოს.
7. Firebase-ის პაროლის აღდგენის სტანდარტული გვერდი იმუშავებს Firebase-ის ნაგულისხმევი email template-ით. თუ პროექტისთვის იყენებთ საიტის `/reset-password` გვერდს, კონფიგურაციამ უნდა გადასცეს Firebase-ის `oobCode`.

## 2. გარემოს ცვლადები

დააკოპირეთ `.env.example` ფაილი `.env` სახელით ლოკალური გამოყენებისთვის და ჩაანაცვლეთ მაგალითები Firebase-ის მნიშვნელობებით.

| ცვლადი | დანიშნულება |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key ბრაუზერისთვის |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase პროექტის ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Web SDK-ის Storage bucket |
| `VITE_FIREBASE_APP_ID` | Firebase Web app ID |
| `VITE_CONTACT_EMAIL` | საჯარო საკონტაქტო ელფოსტა, არჩევითია |
| `FIREBASE_PROJECT_ID` | Admin SDK-ის სამიზნე Firebase პროექტი |
| `FIREBASE_CLIENT_EMAIL` | Admin service account-ის ელფოსტა |
| `FIREBASE_PRIVATE_KEY` | Admin service account-ის გასაღები, საიდუმლო |
| `FIREBASE_STORAGE_BUCKET` | სერვერზე გამოსაყენებელი Storage bucket |
| `FIREBASE_WEB_API_KEY` | Username-ით შესვლისას Firebase Authentication API-ს გასაღები |
| `OPENAI_API_KEY` | აღწერის გენერირების არჩევითი სერვისი, საიდუმლო |
| `OPENAI_BASE_URL` | არჩევითი OpenAI-compatible HTTPS API, ნაგულისხმევია `https://api.openai.com/v1` |
| `OPENAI_MODEL` | არჩევითი მოდელი, ნაგულისხმევია `gpt-4o-mini` |
| `GOOGLE_APPLICATION_CREDENTIALS` | ლოკალური Admin SDK-ისთვის service-account JSON-ის აბსოლუტური მისამართი |
| `VITE_FIREBASE_AUTH_EMULATOR_URL` | მხოლოდ ლოკალური Auth ემულატორი |
| `VITE_FIREBASE_STORAGE_EMULATOR_PORT` | მხოლოდ ლოკალური Storage ემულატორი |
| `FIREBASE_AUTH_EMULATOR_HOST` | მხოლოდ სერვერის Auth ემულატორი |
| `FIRESTORE_EMULATOR_HOST` | მხოლოდ სერვერის Firestore ემულატორი |
| `STORAGE_EMULATOR_HOST` | მხოლოდ სერვერის Storage ემულატორი |
| `BASE44_APP_ID`, `BASE44_API_TOKEN` | ძველი მონაცემების ერთჯერადი ექსპორტის ცვლადები, იხილეთ [მიგრაცია](MIGRATION.md) |

## 3. პირველი Super Administrator

1. ლოკალურ ტერმინალში დააყენეთ Admin SDK-ის ცვლადები და `FIREBASE_PROJECT_ID`.
2. გაუშვით `npm run admin:setup`. გადაამოწმეთ ნაჩვენები პროექტის ID და აკრიფეთ ის დასადასტურებლად.
3. შეიყვანეთ სახელი, Username, Email და 12–128 სიმბოლოს პაროლი. პაროლის ველები ტერმინალში დამალულია.
4. ლოკალურად შედით `http://localhost:3000/admin-login`-ზე. Vercel-ზე მისამართია `https://YOUR_DEPLOYMENT_DOMAIN/admin-login`. პანელის მისამართია `/admin`, ანგარიშების გვერდის მისამართი კი `/admin/users`.
5. საწყისი პაროლის შესაცვლელად მომხმარებელი შესვლის შემდეგ გადადის `/change-password` გვერდზე და იმეორებს მიმდინარე პაროლს. კლიენტის პროფილში ამ გვერდის ბმულია.

## 4. GitHub და Vercel

1. გახსენით ZIP დამოუკიდებელ საქაღალდეში. თქვენი თანხმობის შემდეგ შექმენით ცალკე GitHub რეპოზიტორია ან შეთანხმებულ სამიზნეზე ცალკე branch.
2. ამ საქაღალდეში გაუშვით `git init` და შეამოწმეთ `git status --short`. გადაამოწმეთ, რომ `.env`, service-account JSON, მონაცემების ექსპორტი და `node_modules` ჩამონათვალში არ არის.
3. როცა სამიზნე შეთანხმებულია, გაუშვით `git add .` და შექმენით commit. დააკავშირეთ შეთანხმებული remote და ატვირთეთ მხოლოდ შეთანხმებულ branch-ზე.
4. Vercel-ში აირჩიეთ **New Project**, შემოიტანეთ ეს რეპოზიტორია, აირჩიეთ Node.js 24, დატოვეთ პროექტის root არქივის ძირეულ საქაღალდეზე და გამოიყენეთ `npm run build`. Nitro ამზადებს `.vercel/output` არტეფაქტს. Output Directory ხელით არ მიუთითოთ.
5. დაამატეთ შესაბამისი გარემოს ცვლადები Preview და Production გარემოებში. კონფიდენციალური ცვლადები მონიშნეთ Sensitive-ად. Preview-ისთვის გამოიყენეთ ცალკე Firebase პროექტი.
6. Preview-ზე გადაამოწმეთ ანგარიშების შექმნა, აგენტის და კლიენტის წვდომა, Firebase Storage-ის ბმულები, CMS, ჩატი და მობილური გვერდები. მონაცემების გადატანა და საწარმოო დომენის დაკავშირება ცალკე ეტაპებია.
