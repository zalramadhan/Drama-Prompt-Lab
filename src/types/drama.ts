export type CulturalStyle = 'indonesia' | 'china' | 'campuran';

export type TotalDurationSec = 90 | 120 | 180;

export type SceneDurationSec = 10 | 16;

export type AspectRatio = '9:16' | '16:9';

export type WorkflowStage = 1 | 2 | 3 | 4;

export interface StoryIdea {
  index: number;
  title: string;
  subgenre: string;
  culturalTag: string;
  hook: string;
  summary: string;
  plotTwist: string;
  endingMood: string;
}

export interface CharacterSpec {
  id: string;
  name: string;
  role: string;
  ageAndAppearance: string;
  outfitConsistency: string;
  visualPrompt: string;
  imageAssetKey?: string;
  imageSource?: 'flow-upload' | 'ai';
}

export interface LocationSpec {
  id: string;
  name: string;
  atmosphere: string;
  environmentDetails: string;
  visualPrompt: string;
  imageAssetKey?: string;
  imageSource?: 'flow-upload' | 'ai';
}

export interface SceneSpec {
  sceneNumber: number;
  startSec: number;
  endSec: number;
  beatType: string;
  characterIds: string[];
  locationId: string;
  actionSummary: string;
  dialogueIndo: string;
  cameraDirection: string;
  sfxAndMusic: string;
  videoPrompt: string;
  videoAssetKey?: string;
  videoAspectRatio?: AspectRatio;
}

export interface DramaProject {
  id: string;
  title: string;
  culturalStyle: CulturalStyle;
  customPremise: string;
  activeStage: WorkflowStage;
  ideas: StoryIdea[];
  selectedIdeaIndex: number | null;
  totalDurationSec: TotalDurationSec;
  sceneDurationSec: SceneDurationSec;
  aspectRatio: AspectRatio;
  characters: CharacterSpec[];
  locations: LocationSpec[];
  scenes: SceneSpec[];
  updatedAt: number;
}
