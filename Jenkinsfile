// Jenkinsfile
// The Lifeline Health pipeline, for Jenkins (Class 9: Jenkins Essentials).
// It runs the SAME scripts as .github/workflows/ci-cd.yml:
//   scripts/ci/backend.sh, frontend.sh, package.sh and deploy.sh
// Only the "when" and "where" change. The "what" stays in scripts/ci/.

pipeline {
    // Run on any machine Jenkins has. Ours is the Jenkins server itself.
    agent any

    // Check GitHub for new commits about every 2 minutes.
    // Polling means GitHub never has to reach Jenkins, so port 8080 stays closed to the internet.
    triggers {
        pollSCM('H/2 * * * *')
    }

    // Adds a "Build with Parameters" button. Untick DEPLOY to run the checks only.
    parameters {
        booleanParam(name: 'DEPLOY', defaultValue: true, description: 'Deploy to EC2 after every check passes')
    }

    options {
        timeout(time: 30, unit: 'MINUTES')            // stop a stuck build
        disableConcurrentBuilds()                     // one build at a time, like concurrency in GitHub Actions
        buildDiscarder(logRotator(numToKeepStr: '20')) // keep the last 20 builds only
    }

    // The test database and cache. setup-jenkins.sh installed both on the Jenkins server.
    // The database name ends in _test, so the tests agree to run against it.
    environment {
        DATABASE_URL = 'postgres://lifeline:lifeline@localhost:5432/lifeline_test'
        REDIS_URL    = 'redis://localhost:6379/0'
    }

    stages {
        stage('Tools') {
            steps {
                sh '''
                    echo "Building commit $(git rev-parse --short HEAD) on $(hostname)"
                    node -v
                    npm -v
                    pg_isready -h localhost
                    redis-cli ping
                '''
            }
        }

        // Backend and frontend run side by side, like the two parallel jobs in GitHub Actions.
        stage('Checks') {
            parallel {
                stage('Backend') {
                    steps {
                        sh 'bash scripts/ci/backend.sh'
                    }
                }
                stage('Frontend') {
                    steps {
                        sh 'bash scripts/ci/frontend.sh'
                    }
                }
            }
        }

        stage('Package') {
            steps {
                // The workspace is kept between builds, so remove the last build's release first.
                sh 'rm -rf release && bash scripts/ci/package.sh'
                // Save the release on the build page, like upload-artifact in GitHub Actions.
                archiveArtifacts artifacts: 'release/*.tar.gz', fingerprint: true
            }
        }

        stage('Deploy') {
            when {
                expression { params.DEPLOY }
            }
            steps {
                // Credentials live in Jenkins, never in the code. Jenkins shows them as **** in logs.
                withCredentials([
                    sshUserPrivateKey(credentialsId: 'lifeline-deploy-key',
                                      keyFileVariable: 'SSH_KEY_FILE',
                                      usernameVariable: 'EC2_USER'),
                    string(credentialsId: 'lifeline-ec2-host', variable: 'EC2_HOST')
                ]) {
                    sh 'bash scripts/ci/deploy.sh'
                }
            }
        }

        stage('Smoke test') {
            when {
                expression { params.DEPLOY }
            }
            steps {
                withCredentials([string(credentialsId: 'lifeline-ec2-host', variable: 'EC2_HOST')]) {
                    sh 'python3 scripts/smoke_test.py "http://$EC2_HOST"'
                }
            }
        }
    }

    // post runs after all the stages, whatever happened.
    post {
        success {
            echo 'Green build. Lifeline Health passed every check.'
        }
        failure {
            echo 'Red build. Click the red stage, open its log and read it from the bottom up.'
        }
    }
}
