(async () => {
    const counts = {
        movies: 16,
        shows: 4,
        seasons: 3,
        episodes: 6,
        cast: 6
    };
    const client = window.ApiClient;
    const user = client.getCurrentUserId();
    const fields = "Overview,Genres,Studios,People,Taglines,ProviderIds,OfficialRating,CommunityRating,CriticRating,PremiereDate,EndDate,ProductionYear,RunTimeTicks,Status,Tags";
    const images = {};
    const get = (path, query) => client.getJSON(client.getUrl(path, { userId: user, Fields: fields, EnableImageTypes: "Primary,Backdrop,Logo,Thumb", ...query }));
    const read = (blob) => new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
        return;
    });
    const save = async (id, type, tag, width) => {
        if (!tag || images[id + "/" + type]) {
            return;
        }
        const response = await fetch(client.getImageUrl(id, { type: type, tag: tag, maxWidth: width, quality: 90 }));
        if (response.ok) {
            images[id + "/" + type] = await read(await response.blob());
        }
        return;
    };
    const people = (item) => {
        const actors = (item.People ?? []).filter((person) => person.Type === "Actor").slice(0, counts.cast);
        const crew = (item.People ?? []).filter((person) => person.Type === "Director" || person.Type === "Writer").slice(0, 3);
        return actors.concat(crew);
    };
    const art = async (item) => {
        console.log("Palatina export:", item.SeriesName ? item.SeriesName + " / " + item.Name : item.Name);
        await save(item.Id, "Primary", item.ImageTags?.Primary, 800);
        await save(item.Id, "Backdrop", item.BackdropImageTags?.[0], 1920);
        await save(item.Id, "Logo", item.ImageTags?.Logo, 800);
        await save(item.Id, "Thumb", item.ImageTags?.Thumb, 1280);
        for (const person of item.People) {
            await save(person.Id, "Primary", person.PrimaryImageTag, 400);
        }
        return;
    };
    const clean = (item) => {
        const copy = { ...item, People: people(item) };
        delete copy.Path;
        delete copy.MediaSources;
        return copy;
    };
    const unique = (list) => [...new Map(list.map((item) => [item.Id, item])).values()];
    const resume = (await get("UserItems/Resume", { Limit: 12, MediaTypes: "Video" })).Items;
    const newest = (await get("Items", { IncludeItemTypes: "Movie", Recursive: true, SortBy: "PremiereDate,SortName", SortOrder: "Descending", Limit: counts.movies })).Items;
    const started = resume.filter((item) => item.Type === "Movie").map((item) => item.Id);
    const extra = started.length ? (await get("Items", { Ids: started.join(",") })).Items : [];
    const movies = unique(newest.concat(extra)).map(clean);
    const recent = (await get("Items", { IncludeItemTypes: "Series", Recursive: true, SortBy: "DateLastContentAdded,SortName", SortOrder: "Descending", Limit: counts.shows })).Items.map((item) => item.Id);
    const watched = resume.filter((item) => item.SeriesId).map((item) => item.SeriesId);
    const picked = [...new Set(watched.concat(recent))].slice(0, counts.shows);
    const series = picked.length ? (await get("Items", { Ids: picked.join(",") })).Items : [];
    const shows = [];
    for (const show of series) {
        const all = (await get("Shows/" + show.Id + "/Seasons", {})).Items;
        const wanted = new Set(resume.filter((item) => item.SeriesId === show.Id).map((item) => item.SeasonId));
        const seasons = all.filter((season, index) => index >= all.length - counts.seasons || wanted.has(season.Id));
        const filled = [];
        for (const season of seasons) {
            const episodes = (await get("Shows/" + show.Id + "/Episodes", { SeasonId: season.Id })).Items;
            const kept = episodes.filter((episode, index) => index < counts.episodes || resume.some((item) => item.Id === episode.Id));
            filled.push({ ...clean(season), Episodes: kept.map(clean) });
        }
        shows.push({ ...clean(show), Seasons: filled });
    }
    for (const movie of movies) {
        await art(movie);
    }
    for (const show of shows) {
        await art(show);
        for (const season of show.Seasons) {
            await art(season);
            for (const episode of season.Episodes) {
                await art(episode);
            }
        }
    }
    const library = {
        exported: new Date().toISOString(),
        resume: resume.map((item) => item.Id),
        movies: movies,
        shows: shows,
        images: images
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(library)], { type: "application/json" }));
    link.download = "palatina-library.json";
    link.click();
    console.log("Palatina export: saved", movies.length, "movies,", shows.length, "shows and", Object.keys(images).length, "images");
    return;
})();
