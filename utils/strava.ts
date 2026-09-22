import { Result } from "@/types/socials";
import supabase from "@/utils/supabase-server";

const typeVerb = {
  Run: "Ran",
  Walk: "Walked",
  Swim: "Swam",
};

const getAccessToken = async () => {
  const { data } = await supabase
    .from("API tokens")
    .select("token_name,token,expires_at")
    .eq("api_name", "strava");

  const accessTokenRow = data?.find(
    (entry) => entry.token_name === "access_token",
  );
  const refreshToken = data?.find(
    (entry) => entry.token_name === "refresh_token",
  )?.token!;

  if (accessTokenRow) {
    const { expires_at: expiresAt, token: accessToken } = accessTokenRow;

    if (new Date(expiresAt) > new Date()) {
      // Token still valid
      return accessToken;
    }
  }

  const resToken = await fetch(
    `https://www.strava.com/api/v3/oauth/token?client_id=${process.env.STRAVA_API_CLIENT_ID}&client_secret=${process.env.STRAVA_API_CLIENT_SECRET}&grant_type=refresh_token&refresh_token=${refreshToken}`,
    {
      method: "POST",
    },
  );
  const {
    access_token: newToken,
    refresh_token: newRefreshToken,
    expires_at: tokenExpiresAt,
  } = await resToken.json();

  const tokenExpiresAtDate = new Date(0);
  tokenExpiresAtDate.setUTCSeconds(tokenExpiresAt);

  await supabase
    .from("API tokens")
    .update({
      token: newToken,
      expires_at: tokenExpiresAtDate.toISOString(),
    })
    .eq("api_name", "strava")
    .eq("token_name", "access_token");

  await supabase
    .from("API tokens")
    .update({ token: newRefreshToken })
    .eq("api_name", "strava")
    .eq("token_name", "refresh_token");

  return newToken;
};

const fallback: Result = {
  path: "https://www.strava.com/athletes/28765108",
  title: "Runs, races and parkruns on Strava",
};

const getStrava = async (): Promise<Result> => {
  try {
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
  } catch {
    return fallback;
  }
};

export default getStrava;
