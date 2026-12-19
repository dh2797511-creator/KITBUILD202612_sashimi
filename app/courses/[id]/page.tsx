type Props = {
    params: Promise<{ id: string }>;
};

export default async function CourseDetailPage({ params }: Props) {
    const { id } = await params;

    return (
        <main>
            <h1>Course: {id}</h1>
        </main>
    );
}