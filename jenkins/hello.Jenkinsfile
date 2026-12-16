// jenkins/hello.Jenkinsfile
// Lab 3 of the Jenkins lab guide: your first pipeline.
// Copy everything below into the Script box of a new Pipeline job.

pipeline {
    agent any

    stages {
        stage('Hello') {
            steps {
                echo 'Hello from Jenkins, Lifeline Health!'
            }
        }

        stage('Where am I?') {
            steps {
                sh '''
                    echo "User:      $(whoami)"
                    echo "Server:    $(hostname)"
                    echo "Workspace: $(pwd)"
                    echo "Build:     $BUILD_NUMBER of job $JOB_NAME"
                '''
            }
        }
    }

    post {
        success {
            echo 'Your first pipeline is green.'
        }
    }
}
