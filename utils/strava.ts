import { Result } from "@/types/socials";
import supabase from "@/utils//supabase";

const typeVerb = {
  Run: "Ran",
  Walk: "Walked",
  Swim: "Swam",
};

const getAccessToken = async () => {
  const { data } = await supabase
    .from("API tokens")
    .select("token_name,token,updated_at")
    .eq("api_name", "strava");

  const refreshToken = data?.find(
    (entry) => entry.token_name === "refresh_token",
  )?.token!;

  // TODO: Handle all the errors

  const resToken = await fetch(
    `https://www.strava.com/api/v3/oauth/token?client_id=${process.env.STRAVA_API_CLIENT_ID}&client_secret=${process.env.STRAVA_API_CLIENT_SECRET}&grant_type=refresh_token&refresh_token=${refreshToken}`,
    {
      method: "POST",
    },
  );
  const {
    access_token: newToken,
    // refresh_token: newRefreshToken,
  } = await resToken.json();

  // TODO: Save access and refresh tokens to Supabase
  // TODO: Use access token (and skip getting via refresh token) if it's still valid

  return newToken;
};

const getStrava = async (): Promise<Result> => {
  const accessToken = await getAccessToken();

  const activitiesResponse = await fetch(
    "https://www.strava.com/api/v3/athlete/activities",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const activities = await activitiesResponse.json();
  const mostRecentActivity = activities[0];

  console.log(mostRecentActivity);

  let name = mostRecentActivity.name;

  if (!name) {
    const action = typeVerb[mostRecentActivity.type as keyof typeof typeVerb]
      ? `${typeVerb[mostRecentActivity.type as keyof typeof typeVerb]} `
      : "";

    const distance = parseFloat(
      (Math.round(mostRecentActivity.distance) / 1000).toFixed(2),
    );

    name = `${action}${distance}km`;
  }

  const date = new Date(mostRecentActivity.start_date_local);
  const day = date.toLocaleDateString("en-GB", { weekday: "long" });

  return {
    path: `https://www.strava.com/activities/${mostRecentActivity.id}`,
    title: `${name} on ${day}`,
  };
};

export default getStrava;
