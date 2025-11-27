import { SurveyQuestion, CategoryId } from "../types";
import { getSurveyQuestionAction } from "../app/actions";

// This service now acts as a client-side bridge to the Server Action.
// This ensures the API KEY is not exposed to the client.

export const fetchSurveyQuestion = async (category: CategoryId, previousTopics: string[] = []): Promise<SurveyQuestion> => {
  try {
    const question = await getSurveyQuestionAction(category, previousTopics);
    return question;
  } catch (error) {
    console.error("Error fetching question:", error);
    throw error;
  }
};
