# Bubble from Developer Akademie - What is this app cabable off?

## This app is a clone like the chat App Slak!
## You register, signUp and in an instant you're within the Welcome-Channel!
<img width="1729" height="1283" alt="grafik" src="https://github.com/user-attachments/assets/16344897-e622-4286-8191-19bf93f9d272" />

## After signing up, you get a all your friends on the left side, your main chat window in the center and threads for spezial communication on the right!
<img width="1631" height="1156" alt="grafik" src="https://github.com/user-attachments/assets/07be5b6b-3531-4d6a-9420-6637c9722bcf" />

## You get also threads to make a deep dive into various topics, and react to it with different emoji's
<img width="1589" height="1172" alt="grafik" src="https://github.com/user-attachments/assets/61cfd6bd-37ce-482f-afc9-69f28cb7bf7d" />

## What special option do you get on Bubble?
Well, I build basic option into it and also some special ones, like your able to invite Members into a channel, leave a channel!
Your also able to edit messages, edit your profile Name and Image and of course signIn with Google :)

## Stack:
## I build this app with the Angular framework from google, i use Supabse as BAAS (Backend as a Service) to handle the data and show Users all important information.

# How to run this App?

````bash clone the repo into your folder
git clone https://github.com/studyguy5/DA-Bubble.git
````

````bash switch in the right folder, you just cloned the repo in
cd DA-Bubble
````

````bash clean installation of all packages from node_modules and packeage.json
npm ci
````
## Next or additional steps to run the app!
1) the fundamental requirenment is to have node.js installed! if not - you need to install it on your PC from nodejs.org
2) after that, node.js reads package.json (wish List) and package.lock.json (Shopping List) and installs all the packages you need for the project in node_modules, which are created whenn you type npm ci (clean install)
3) after that, you need to decide which way you want to setup the database or use just mine - the most commone case is to use my shema via migration file and create with it the same shema local on your network with docker

## After that, you have three options to use the application

1. **Use your own database with my schema**
   The schema is included in this repo as migrations (`supabase/migrations/`).
   Requires Docker and the Supabase CLI.
  `npx supabase start` uses the existing migration-file and create it within you local instance
  bevore that, docker must be running, because supabase is a Backend as a Service and needs an environment (container)
   - **Local instance:**
     ```bash
     npx supabase start
     npx supabase status
     ```
     Status shows you your own key from the instance, to use it in api calls
     This starts a local Supabase stack and applies all migrations automatically.

   - **Your own cloud instance:** create a project on supabase.com, then
  1) create you supabase cloud instance without any shema
  2) log in to your cloud instace from VS_Code with `supabse login`
  3) `supabase link --project-ref <your-reference>`
  4) `npx supabase db push --remote --include-seed`
  5) public key and URL into your environemts.prod.ts
     
  In this case you use my shema without my instance and push it to your own cloud instance, then connect it via Project URL and public key
   Then put the URL and anon key of your instance into `environment.ts` / `environment.prod.ts`.
   `export const environment = {
      production: false,
          supabaseUrl: 'http://127.0.0.1:54321',
          supabasePublishKey: 'DEIN_PUBLISHABLE_KEY'
      };
`
   2. **Use the live version** of the app: https://dabubble-3237.developerakademie.net/angular-projects/index.html (only temporarly available)
3) you using only my live Version of the app, that would be (not ready yet) 
````
https://leonhardsiegele.at/project_DaBubble/index.html
````


# Deploy additional Information

## Deployment

The app is served from a subfolder (`/angular-projects/`), not from the root of the domain.

```bash
npm run build:deploy
```

Then upload the **contents** of `dist/dabubble/browser/` to the `angular-projects` folder on your server, including the hidden `.htaccess` file.

To use a different folder, change the path in these three places:

| File | Setting |
|---|---|
| `angular.json` | `baseHref` |
| `package.json` | `--base-href` in `build:deploy` |
| `public/.htaccess` | `RewriteBase` |

If the app runs at the root of the domain, use `/` instead.
This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.13.

## Development server

To start a local development server, run:

```bash
npm start
```

This is a shortcut for `npx ng serve`.

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To create a production build for deployment, run:

```bash
npm run build:deploy
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
