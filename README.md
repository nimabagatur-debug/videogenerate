# Frame Film Studio

Extract and copy all contents into the root of your existing GitHub project, including api/ and studio.js. Commit to the branch used by Vercel. Use the Other preset with no build command. Redeploy if your project does not deploy automatically. Keep the existing production URL to retain browser history between versions.

Keep NVIDIA_API_KEY and STUDIO_PASSWORD server-side in Vercel. Choose a new random private studio password of at least 20 ASCII characters, especially if the previous one was shared in chat. Redeploy after changing environment variables. Leave FAL_KEY unset for NVIDIA-only use. Never enter an API key in the website. The page is public and generation requires the password. Use Vercel access controls or rate limits before sharing.

## First shot
1. Enter the studio password. Keep FLUX 3, Square, one image, no reference and blank sampling options. Use a short prompt and generate.
2. Save the image. Try Gobi example for a wide shot with character notes. Use as reference locks FLUX 3 until removed. References are resized to at most 1280 pixels and converted to JPEG. Check identity manually. Only send images you can share with the selected provider.
3. For variations use 2–4 sequential calls. Each consumes quota. Blank seed uses provider defaults. An explicit seed increments per image. Reuse restores the combined prompt and sampling controls. Attach any reference again. Results can vary with model versions. Clear optional controls if rejected.
4. Enhance calls NVIDIA chat. Set PROMPT_MODEL to another supported NVIDIA chat model ID if needed. Undo restores the prompt. Additional models, reference input and sampling controls depend on NVIDIA access and schema. No automatic paid fallback.
5. This browser retains up to 30 generated images with prompts in IndexedDB. Anyone using this browser profile can view them. Download important work. Clearing site data removes history. The reference upload and password are not saved by the app.

## Optional video
Wan uses fal.ai separately. Review charges at https://fal.ai/models/fal-ai/wan/v2.2-a14b/image-to-video . Add FAL_KEY from https://fal.ai/dashboard/keys to Vercel only if you want paid video. Redeploy. Choose Animate or upload a frame on Wan video, enter motion instructions, check authorization and submit once. Check existing job resumes polling without submitting again. Only the last pending ID is saved locally. Download videos immediately. If a request fails, check fal history before resubmitting. Closing the browser does not cancel a paid job.
Cosmos opens the original /video.html. NVIDIA previously returned HTTP 404 for this video endpoint. This update does not fix NVIDIA availability.
