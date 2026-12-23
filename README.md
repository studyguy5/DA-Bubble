# Bubble from Developer Akademie - What is this app cabable off?

## This app is a clone like the chat App Slak!
## You register, signUp and in an instant you're within the Welcome-Channel!
<img width="1729" height="1283" alt="grafik" src="https://github.com/user-attachments/assets/16344897-e622-4286-8191-19bf93f9d272" />

## After signing up, you get a all your friends on the left side, your main chat window in the center and threads for spezial communication on the right!
<img width="1631" height="1156" alt="grafik" src="https://github.com/user-attachments/assets/07be5b6b-3531-4d6a-9420-6637c9722bcf" />

## You get also threads to mmake a deep dive in a various topics, like it with different emoji's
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
1) use my database to chat, by creating an environment folder, take my public key and supabase URL and put it into environments.prod.ts, so you can read, write within my shema according to RSL Policys
2) create youre own Database from scratch or I give you my clone by
   ````
   npx supabase link  & npx supabase db pull
   ````
but you need docker for this in order to clone my database shema, if you wnat it exactly like mine, after that your able to choose between a local instanz and a cloud instance, but with exactly my shema
3) you using only my live Version of the app, that would be 
````(not ready yet)
https://leonhardsiegele.at/projects/dabubble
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
npm run build:deploy
```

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

To build the project run:

```bash
npm build:deploy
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
