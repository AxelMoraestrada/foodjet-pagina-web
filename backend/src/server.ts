import { app } from "./app";

process.env.APP_URL ||= process.env.RENDER_EXTERNAL_URL; // Render la define sola

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`API de FoodJet en el puerto ${port}`);
});
