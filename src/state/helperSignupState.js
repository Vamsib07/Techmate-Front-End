import { atom } from "recoil";

export const helperSignupDefaults = {
  user_id: null,
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  country: "United States",
  languages: ["English"],
  experience_level: "",
  categories: [],
  bio: "",
  rate_30_minutes: 15,
  rate_60_minutes: 25,
  hourly_rate: 25,
  preferred_user_types: [],
  traits: {
    patience: 3,
    calmness: 3,
    friendliness: 3,
    clarity: 3,
    senior_comfort: 3,
  },
  communication_style: [],
  reassurance_message: "",
  profile_picture_url: "",
};

export const helperSignupStepState = atom({
  key: "helperSignupStepState",
  default: 1,
});

export const helperSignupFormState = atom({
  key: "helperSignupFormState",
  default: helperSignupDefaults,
});

export const helperSignupSubmittingState = atom({
  key: "helperSignupSubmittingState",
  default: false,
});

export const helperSignupErrorState = atom({
  key: "helperSignupErrorState",
  default: "",
});
